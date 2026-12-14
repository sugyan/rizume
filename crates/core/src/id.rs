//! Ids for users and other rows: random 128-bit values, written as 32
//! lowercase hexadecimal digits.

/// The id written for 16 random bytes. The caller supplies the bytes, so
/// this crate never reads a random source.
pub fn new_id(bytes: [u8; 16]) -> String {
    bytes.iter().map(|byte| format!("{byte:02x}")).collect()
}

/// Whether `text` is written the way [`new_id`] writes an id.
pub fn is_id(text: &str) -> bool {
    text.len() == 32
        && text
            .bytes()
            .all(|byte| matches!(byte, b'0'..=b'9' | b'a'..=b'f'))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ids_are_32_hex_digits() {
        let id = new_id([
            0x00, 0x01, 0x23, 0x45, 0x67, 0x89, 0xab, 0xcd, 0xef, 0xfe, 0xdc, 0xba, 0x98, 0x76,
            0x54, 0xff,
        ]);
        assert_eq!(id, "000123456789abcdeffedcba987654ff");
        assert!(is_id(&id));
    }

    #[test]
    fn other_text_is_not_an_id() {
        for text in [
            "",
            "000123456789abcdeffedcba987654f",
            "000123456789abcdeffedcba987654fff",
            "000123456789ABCDEFFEDCBA987654FF",
            "000123456789abcdeffedcba987654fg",
            "did:plc:abcdefghijklmnopqrstuvwx",
        ] {
            assert!(!is_id(text), "{text:?}");
        }
    }
}
