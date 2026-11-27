# Zero-Server Ed25519 Paywall Security Checklist

- [ ] **Private Key Isolation**: `private.pkcs8.b64` / `.pem` lives outside the repository with `chmod 600` permissions and is listed in global/repo `.gitignore`.
- [ ] **Canonical Signed Prefix**: Both issuer and verifier sign/verify exact UTF-8 bytes of `OPC1.${payloadB64}` (never raw decoded JSON).
- [ ] **Product Slug + Expiry Enforcement**: Verifier checks `(payload.p === expectedSlug || payload.p === "*")` and rejects `payload.exp > 0 && nowSec > payload.exp`.
- [ ] **No Naked Paid Downloads**: Public `docs/downloads/` contains zero unencrypted paid `.zip` archives; Pro bundles use AES-256-GCM `.enc` containers.
- [ ] **Instant Post-Verification UX**: Upon valid `OPC1.` verification, the app unlocks Pro features or downloads the decrypted `.zip` immediately without asking the buyer to email support.
- [ ] **Tamper Unit Tests**: Automated tests cover valid key, wildcard `*` key, 1-byte payload tamper (`BAD_SIGNATURE`), wrong product (`PRODUCT_MISMATCH`), and expired token (`EXPIRED`).
