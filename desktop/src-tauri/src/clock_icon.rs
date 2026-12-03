//! The menu bar picture while a focus session runs: a plain clock, drawn as the Mac's own menu bar symbols are (a round
//! outline and a hand, smooth edges, the weight of SF Symbols' regular clock), whose hand turns once a minute. The time
//! left beside it is the status item's own title, in the menu bar's font (`tray.rs`), not drawn here.
//!
//! It is black with transparency, shown as a template image, so macOS tints it for a light or a dark menu bar. Pixels are
//! at 2× (`SCALE`): 36 px is the menu bar's 18 pt, the size Apple's own symbols there are drawn in.

/// Pixels per point: the picture is drawn for a Retina screen and handed over at this scale.
pub const SCALE: f64 = 2.0;
/// The picture's side in pixels (18 pt).
pub const SIZE: usize = 36;

/// The outline: its radius (to the middle of the line) and the line's width, in pixels — a 15 pt circle, 1.4 pt thick.
const RING_RADIUS: f32 = 13.6;
const LINE: f32 = 2.8;
/// The hand: how far it reaches from the centre, in pixels.
const HAND: f32 = 8.4;
/// Each pixel is sampled at this many points per side, so the edges are smoothed as the system's are.
const SAMPLES: usize = 4;

fn distance_to_segment(px: f32, py: f32, (ax, ay): (f32, f32), (bx, by): (f32, f32)) -> f32 {
    let (dx, dy) = (bx - ax, by - ay);
    let t = (((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)).clamp(0.0, 1.0);
    ((px - ax - t * dx).powi(2) + (py - ay - t * dy).powi(2)).sqrt()
}

/// Draws the clock with its hand where `elapsed_seconds` puts it (one turn a minute, at twelve on the minute).
/// Returns RGBA bytes, the width and the height.
pub fn render(elapsed_seconds: f64) -> (Vec<u8>, u32, u32) {
    let centre = SIZE as f32 / 2.0;
    let angle = ((elapsed_seconds.rem_euclid(60.0)) / 60.0 * std::f64::consts::TAU) as f32;
    let tip = (centre + HAND * angle.sin(), centre - HAND * angle.cos());
    let inside = |x: f32, y: f32| {
        let from_centre = ((x - centre).powi(2) + (y - centre).powi(2)).sqrt();
        (from_centre - RING_RADIUS).abs() <= LINE / 2.0 || distance_to_segment(x, y, (centre, centre), tip) <= LINE / 2.0
    };
    let mut rgba = Vec::with_capacity(SIZE * SIZE * 4);
    for py in 0..SIZE {
        for px in 0..SIZE {
            let mut covered = 0;
            for sy in 0..SAMPLES {
                for sx in 0..SAMPLES {
                    let x = px as f32 + (sx as f32 + 0.5) / SAMPLES as f32;
                    let y = py as f32 + (sy as f32 + 0.5) / SAMPLES as f32;
                    covered += inside(x, y) as usize;
                }
            }
            let alpha = (covered * 255 / (SAMPLES * SAMPLES)) as u8;
            rgba.extend_from_slice(&[0, 0, 0, alpha]);
        }
    }
    (rgba, SIZE as u32, SIZE as u32)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn alpha_at(bytes: &[u8], x: usize, y: usize) -> u8 {
        bytes[(y * SIZE + x) * 4 + 3]
    }

    #[test]
    fn it_is_the_menu_bars_size() {
        let (bytes, width, height) = render(0.0);
        assert_eq!((width, height), (SIZE as u32, SIZE as u32));
        assert_eq!(bytes.len(), SIZE * SIZE * 4);
    }

    #[test]
    fn the_hand_points_up_at_the_start_and_turns() {
        let (start, ..) = render(0.0);
        assert_eq!(alpha_at(&start, 18, 12), 255, "up");
        assert_eq!(alpha_at(&start, 24, 18), 0, "not right");
        let (quarter, ..) = render(15.0);
        assert_eq!(alpha_at(&quarter, 24, 18), 255, "right after 15 s");
        assert_eq!(alpha_at(&quarter, 18, 12), 0, "no longer up");
    }

    #[test]
    fn the_outline_is_round_with_smooth_edges() {
        let (bytes, ..) = render(0.0);
        assert_eq!(alpha_at(&bytes, 18, 4), 255, "top of the ring");
        assert_eq!(alpha_at(&bytes, 0, 0), 0, "corner");
        assert!(bytes.chunks(4).any(|pixel| pixel[3] > 0 && pixel[3] < 255), "smoothed edges");
    }
}
