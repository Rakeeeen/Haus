//! Signing in with Google from the Mac app. Google refuses to sign in inside an app's own web view, so the sign-in
//! happens in the Mac's browser, the way other desktop apps do it (RFC 8252, "loopback redirect"):
//!
//! 1. The page asks for it (`start_google_sign_in`). This listens on a free port of 127.0.0.1, which only this Mac can
//!    reach, and opens the browser at Haus's own site with `?desktop-sign-in=<port>&state=<random>`.
//! 2. There (`features/auth/DesktopSignIn.tsx`), Google's usual sign-in runs, and the browser is sent back to
//!    `http://127.0.0.1:<port>/callback` with Google's tokens and the same `state`.
//! 3. A callback whose `state` matches is the answer: its tokens go back to the page, which signs in with them.
//!
//! The `state` is what stops any other page from handing the app someone else's sign-in.

use std::collections::HashMap;
use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::time::{Duration, Instant};

use serde::Serialize;
use tauri::{AppHandle, Manager};

/// How long the app waits for the browser before giving up.
const WAIT: Duration = Duration::from_secs(5 * 60);

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GoogleTokens {
    id_token: String,
    access_token: Option<String>,
}

fn random_hex(bytes: usize) -> Result<String, String> {
    let mut buffer = vec![0u8; bytes];
    std::fs::File::open("/dev/urandom").and_then(|mut f| f.read_exact(&mut buffer)).map_err(|e| e.to_string())?;
    Ok(buffer.iter().map(|b| format!("{b:02x}")).collect())
}

fn percent_decode(text: &str) -> String {
    let hex = |b: u8| (b as char).to_digit(16).map(|d| d as u8);
    let bytes = text.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        let escaped = (bytes[i] == b'%' && i + 2 < bytes.len())
            .then(|| Some(hex(bytes[i + 1])? * 16 + hex(bytes[i + 2])?))
            .flatten();
        match (escaped, bytes[i]) {
            (Some(byte), _) => {
                out.push(byte);
                i += 3;
                continue;
            }
            (None, b'+') => out.push(b' '),
            (None, other) => out.push(other),
        }
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

/// The query of a request's first line (`GET /callback?a=1&b=2 HTTP/1.1`), when it is for `/callback`.
fn callback_query(request: &str) -> Option<HashMap<String, String>> {
    let target = request.lines().next()?.split_whitespace().nth(1)?;
    let query = target.strip_prefix("/callback?")?;
    Some(
        query
            .split('&')
            .filter_map(|pair| pair.split_once('='))
            .map(|(key, value)| (percent_decode(key), percent_decode(value)))
            .collect(),
    )
}

fn answer(stream: &mut TcpStream, status: &str, body: &str) {
    let page = format!(
        "<!doctype html><meta charset=utf-8><title>Haus</title>\
         <body style=\"font:15px -apple-system,sans-serif;display:grid;place-items:center;height:90vh;background:#0a0a0a;color:#d6d6d6\">\
         <p>{body}</p><script>history.replaceState(null, '', '/')</script>"
    );
    let _ = write!(
        stream,
        "HTTP/1.1 {status}\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n{page}",
        page.len()
    );
}

/// Waits for the browser's callback with this `state`, then returns its tokens.
fn wait_for_callback(listener: TcpListener, state: &str) -> Result<GoogleTokens, String> {
    listener.set_nonblocking(true).map_err(|e| e.to_string())?;
    let deadline = Instant::now() + WAIT;
    while Instant::now() < deadline {
        let (mut stream, _) = match listener.accept() {
            Ok(connection) => connection,
            Err(e) if e.kind() == std::io::ErrorKind::WouldBlock => {
                std::thread::sleep(Duration::from_millis(100));
                continue;
            }
            Err(e) => return Err(e.to_string()),
        };
        let _ = stream.set_nonblocking(false);
        let _ = stream.set_read_timeout(Some(Duration::from_secs(5)));
        let mut buffer = vec![0u8; 16 * 1024];
        let read = stream.read(&mut buffer).unwrap_or(0);
        let request = String::from_utf8_lossy(&buffer[..read]).into_owned();
        let Some(query) = callback_query(&request) else {
            answer(&mut stream, "404 Not Found", "Not here.");
            continue;
        };
        if query.get("state").map(String::as_str) != Some(state) {
            answer(&mut stream, "400 Bad Request", "This sign-in wasn't started by Haus. Start it again from the app.");
            continue;
        }
        if let Some(error) = query.get("error") {
            answer(&mut stream, "200 OK", "Sign-in didn't finish. You can close this tab and try again from Haus.");
            return Err(error.clone());
        }
        let Some(id_token) = query.get("id_token").filter(|t| !t.is_empty()).cloned() else {
            answer(&mut stream, "400 Bad Request", "Google sent no sign-in. Try again from Haus.");
            continue;
        };
        answer(&mut stream, "200 OK", "You're signed in to Haus. You can close this tab.");
        return Ok(GoogleTokens { id_token, access_token: query.get("access_token").filter(|t| !t.is_empty()).cloned() });
    }
    Err("timeout".into())
}

/// Opens the sign-in in the browser and waits for it. The site is the one the app's window shows (the live site, or a
/// local one while testing), so the sign-in page is the same version as the app.
#[tauri::command]
pub async fn start_google_sign_in(app: AppHandle) -> Result<GoogleTokens, String> {
    let window = app.get_webview_window("main").ok_or("no window")?;
    let site = window.url().map_err(|e| e.to_string())?;
    let origin = site.origin().ascii_serialization();
    let listener = TcpListener::bind("127.0.0.1:0").map_err(|e| e.to_string())?;
    let port = listener.local_addr().map_err(|e| e.to_string())?.port();
    let state = random_hex(16)?;
    let url = format!("{origin}/?desktop-sign-in={port}&state={state}");
    std::process::Command::new("open").arg(&url).spawn().map_err(|e| e.to_string())?;

    let tokens = tauri::async_runtime::spawn_blocking(move || wait_for_callback(listener, &state))
        .await
        .map_err(|e| e.to_string())??;
    crate::show_main_window(&app);
    Ok(tokens)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_the_callback_query() {
        let query = callback_query("GET /callback?state=ab12&id_token=x.y%2Bz&access_token=ya29 HTTP/1.1\r\nHost: x\r\n").unwrap();
        assert_eq!(query["state"], "ab12");
        assert_eq!(query["id_token"], "x.y+z");
        assert_eq!(query["access_token"], "ya29");
    }

    #[test]
    fn other_paths_are_not_the_callback() {
        assert!(callback_query("GET /favicon.ico HTTP/1.1").is_none());
    }

    #[test]
    fn a_broken_escape_is_kept_as_it_is() {
        assert_eq!(percent_decode("a%zzb%4"), "a%zzb%4");
    }
}
