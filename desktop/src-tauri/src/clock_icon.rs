//! The menu bar picture while a focus session runs: Haus's pixel clock (the face of `ui/pixelClockFace.tsx`, one turn of
//! the hand a minute) and the time left in dot-matrix digits (`DM` in `ui/TimerComponents.tsx`).
//!
//! It is drawn dot by dot on the Retina pixel grid — every dot of the face, the hand and the digits is whole pixels, nothing
//! is smoothed — so it is as sharp as the menu bar's own text. It is black with transparency, shown as a template image,
//! so macOS tints it for a light or a dark menu bar. Pixels are at 2× (`SCALE`): 36 px tall is the menu bar's 18 pt.

/// Pixels per point: the picture is drawn for a Retina screen and handed over at this scale.
pub const SCALE: f64 = 2.0;
/// The picture's height in pixels (18 pt).
pub const HEIGHT: usize = 36;

// ── The clock: a 10 × 10 grid of 2 px dots with a 1 px gap (29 px, 14.5 pt), the same dots as the digits ─────────────
const GRID: usize = 10;
const PITCH: usize = 3;
const CLOCK: usize = GRID * PITCH - (PITCH - DOT);
const CLOCK_Y: usize = (HEIGHT - CLOCK) / 2;
const FACE_RADIUS: f32 = 4.95;
const RIM_FROM: f32 = 4.1;
const HOUR_MARKS: [(usize, usize); 8] = [(1, 4), (1, 5), (8, 4), (8, 5), (4, 1), (5, 1), (4, 8), (5, 8)];
// How dark each kind of dot is (the app's faint face, darker rim, darker hour marks); the hand and hub are solid.
const FACE_ALPHA: u8 = 90;
const RIM_ALPHA: u8 = 150;
const MARK_ALPHA: u8 = 215;
/// The hand, in dots from the centre: its reach, its short tail, and how close a dot's centre must be to be lit.
const HAND_LENGTH: f32 = 3.9;
const HAND_TAIL: f32 = 0.6;
const HAND_HALF_WIDTH: f32 = 0.55;

// ── The digits: 4 × 5 dots, each 2 px with a 1 px gap (7 pt tall) ─────────────────────────────────────────────────────
const DIGITS: [[[u8; 4]; 5]; 10] = [
    [[1, 1, 1, 1], [1, 0, 0, 1], [1, 0, 0, 1], [1, 0, 0, 1], [1, 1, 1, 1]],
    [[0, 0, 1, 0], [0, 1, 1, 0], [0, 0, 1, 0], [0, 0, 1, 0], [0, 1, 1, 1]],
    [[1, 1, 1, 1], [0, 0, 0, 1], [1, 1, 1, 1], [1, 0, 0, 0], [1, 1, 1, 1]],
    [[1, 1, 1, 1], [0, 0, 0, 1], [0, 1, 1, 1], [0, 0, 0, 1], [1, 1, 1, 1]],
    [[1, 0, 0, 1], [1, 0, 0, 1], [1, 1, 1, 1], [0, 0, 0, 1], [0, 0, 0, 1]],
    [[1, 1, 1, 1], [1, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 1], [1, 1, 1, 1]],
    [[1, 1, 1, 1], [1, 0, 0, 0], [1, 1, 1, 1], [1, 0, 0, 1], [1, 1, 1, 1]],
    [[1, 1, 1, 1], [0, 0, 0, 1], [0, 0, 1, 0], [0, 1, 0, 0], [0, 1, 0, 0]],
    [[1, 1, 1, 1], [1, 0, 0, 1], [1, 1, 1, 1], [1, 0, 0, 1], [1, 1, 1, 1]],
    [[1, 1, 1, 1], [1, 0, 0, 1], [1, 1, 1, 1], [0, 0, 0, 1], [0, 0, 0, 1]],
];
const DOT: usize = 2;
const DOT_PITCH: usize = 3;
const DIGIT_W: usize = 4 * DOT_PITCH - (DOT_PITCH - DOT);
const DIGIT_H: usize = 5 * DOT_PITCH - (DOT_PITCH - DOT);
const TEXT_Y: usize = (HEIGHT - DIGIT_H) / 2;
/// Space between the clock and the time, and between two characters.
const CLOCK_GAP: usize = 7;
const CHAR_GAP: usize = DOT_PITCH;
const COLON_ALPHA: u8 = 170;

/// An alpha-only picture made of whole-pixel squares.
struct Canvas {
    width: usize,
    alpha: Vec<u8>,
}

impl Canvas {
    fn new(width: usize) -> Self {
        Self { width, alpha: vec![0; width * HEIGHT] }
    }

    fn square(&mut self, x: usize, y: usize, side: usize, alpha: u8) {
        for py in y..(y + side).min(HEIGHT) {
            for px in x..(x + side).min(self.width) {
                self.alpha[py * self.width + px] = alpha;
            }
        }
    }

    /// Black, with the painted alpha: RGBA bytes.
    fn into_rgba(self) -> Vec<u8> {
        self.alpha.iter().flat_map(|&a| [0, 0, 0, a]).collect()
    }
}

/// Whether the hand covers the square at (row, col) when it points at `angle` (radians, clockwise from twelve).
fn hand_covers(row: usize, col: usize, angle: f32) -> bool {
    let half = GRID as f32 / 2.0;
    let (x, y) = (col as f32 + 0.5 - half, row as f32 + 0.5 - half);
    let (dx, dy) = (angle.sin(), -angle.cos());
    let along = (x * dx + y * dy).clamp(-HAND_TAIL, HAND_LENGTH);
    let (nx, ny) = (x - along * dx, y - along * dy);
    nx * nx + ny * ny <= HAND_HALF_WIDTH * HAND_HALF_WIDTH
}

fn draw_clock(canvas: &mut Canvas, elapsed_seconds: f64) {
    let angle = ((elapsed_seconds.floor() % 60.0) * 6.0).to_radians() as f32;
    let half = GRID as f32 / 2.0;
    for row in 0..GRID {
        for col in 0..GRID {
            let distance = ((col as f32 + 0.5 - half).powi(2) + (row as f32 + 0.5 - half).powi(2)).sqrt();
            if distance > FACE_RADIUS {
                continue;
            }
            // The hub is the four middle dots, as the app's clock's centre sits on their shared corner.
            let hub = (row == GRID / 2 - 1 || row == GRID / 2) && (col == GRID / 2 - 1 || col == GRID / 2);
            let alpha = if hub || hand_covers(row, col, angle) {
                255
            } else if distance > RIM_FROM {
                RIM_ALPHA
            } else if HOUR_MARKS.contains(&(row, col)) {
                MARK_ALPHA
            } else {
                FACE_ALPHA
            };
            canvas.square(col * PITCH, CLOCK_Y + row * PITCH, DOT, alpha);
        }
    }
}

fn char_width(c: char) -> usize {
    match c {
        ':' => DOT,
        '+' => 3 * DOT_PITCH - (DOT_PITCH - DOT),
        _ => DIGIT_W,
    }
}

fn text_width(text: &str) -> usize {
    text.chars().map(|c| char_width(c) + CHAR_GAP).sum::<usize>().saturating_sub(CHAR_GAP)
}

fn draw_text(canvas: &mut Canvas, x0: usize, text: &str) {
    let mut x = x0;
    for c in text.chars() {
        let dots: Vec<(usize, usize, u8)> = match c {
            ':' => vec![(1, 0, COLON_ALPHA), (3, 0, COLON_ALPHA)],
            '+' => vec![(1, 1, 255), (2, 0, 255), (2, 1, 255), (2, 2, 255), (3, 1, 255)],
            _ => {
                let digit = c.to_digit(10).unwrap_or(0) as usize;
                (0..5)
                    .flat_map(|row| (0..4).map(move |col| (row, col)))
                    .filter(|&(row, col)| DIGITS[digit][row][col] == 1)
                    .map(|(row, col)| (row, col, 255))
                    .collect()
            }
        };
        for (row, col, alpha) in dots {
            canvas.square(x + col * DOT_PITCH, TEXT_Y + row * DOT_PITCH, DOT, alpha);
        }
        x += char_width(c) + CHAR_GAP;
    }
}

/// The clock with its hand at `elapsed_seconds`, and `text` beside it ("24:13", "+03:20"; empty for the clock alone):
/// RGBA bytes, width, height (pixels at `SCALE`).
pub fn render(elapsed_seconds: f64, text: &str) -> (Vec<u8>, u32, u32) {
    let width = if text.is_empty() { CLOCK } else { CLOCK + CLOCK_GAP + text_width(text) };
    let mut canvas = Canvas::new(width);
    draw_clock(&mut canvas, elapsed_seconds);
    if !text.is_empty() {
        draw_text(&mut canvas, CLOCK + CLOCK_GAP, text);
    }
    (canvas.into_rgba(), width as u32, HEIGHT as u32)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn alpha_at(bytes: &[u8], width: u32, x: usize, y: usize) -> u8 {
        bytes[(y * width as usize + x) * 4 + 3]
    }

    #[test]
    fn the_picture_fits_its_text() {
        let (bytes, width, height) = render(0.0, "24:13");
        assert_eq!(height as usize, HEIGHT);
        assert_eq!(bytes.len(), (width * height * 4) as usize);
        // The last digit's right column ("3" is lit there on every row) reaches the picture's edge.
        assert_eq!(alpha_at(&bytes, width, width as usize - 1, TEXT_Y), 255);
    }

    #[test]
    fn every_pixel_is_a_whole_shade() {
        // Nothing smoothed: each pixel is empty or one of the face's few shades.
        let (bytes, _, _) = render(23.0, "+00:23");
        let shades = [0, FACE_ALPHA, RIM_ALPHA, MARK_ALPHA, COLON_ALPHA, 255];
        assert!(bytes.chunks(4).all(|px| shades.contains(&px[3])));
    }

    #[test]
    fn the_clock_alone_is_just_the_clock() {
        assert_eq!(render(0.0, "").1 as usize, CLOCK);
    }

    #[test]
    fn overtime_is_wider_than_the_countdown() {
        assert!(render(0.0, "+03:20").1 > render(0.0, "03:20").1);
    }

    #[test]
    fn the_hand_turns_and_points_up_at_the_start() {
        assert_ne!(render(0.0, "").0, render(15.0, "").0);
        // At 0 s the hand points to twelve: a square well above the hub, in a middle column, is solid.
        let (bytes, width, _) = render(0.0, "");
        assert_eq!(alpha_at(&bytes, width, (GRID / 2) * PITCH, CLOCK_Y + 3 * PITCH), 255);
    }
}

