# Textbook research notes — Cybersecurity, HTTPS and the TLS handshake

Source book: *Programming and Artificial Intelligence, Part One: An
Introduction to Information and Communication Technology*, Egyptian
Baccalaureate, 2nd Year. © 2026 Ministry of Education and Technical
Education, Egypt (copyright page, PDF p. 2).

Extraction method: the uploaded PDF (104 pages) was parsed with PyMuPDF —
outline destinations gave the page map, text was extracted per page, and
the key pages were also rendered to images and read visually (the
“HTTPS Communication Flow” diagram on printed p. 35 is partly graphical,
so its labels were transcribed from the render). Printed page numbers
below are the book’s own footer numbers. This file paraphrases the book;
only very short phrases are quoted, always with a page reference.

## Page map (relevant parts only)

| Section | Printed pages | Relevance to Secured |
|---|---|---|
| 2-1 Cryptographic Technologies and Authentication | 33–40 | Core: HTTPS definition (p. 34), 3-stage model + diagram (pp. 34–35), certificates/signatures (p. 36), exercises (pp. 37–40) |
| 2-2 Network Security Design | 41–47 | Tangential: firewall / VPN / DMZ “defense in depth” layers (pp. 42–43). No TLS handshake detail. |
| 2-3 Incident Response and Risk Management | 48–54 | Not about TLS; skimmed, nothing used. |
| 3-2 Web Application Communication Methods | 62–67 | HTTPS defined again (p. 63); “SSL/TLS” wording in answers/key-takeaway (pp. 65, 67); client/server model. |

## What the book says (own words)

**Definition of HTTPS (§2-1, p. 34; repeated §3-2, p. 63).** HTTPS is HTTP
with TLS encryption added. It is presented as providing three things —
encryption of the content, detection of tampering, and verification of
the communication partner — against eavesdropping, tampering and
impersonation. The procedure that establishes the secure communication
is called the TLS handshake.

**The 3-stage shorthand (§2-1, p. 34 table + p. 35 diagram “HTTPS
Communication Flow”).**

1. *Connection* — the web server sends a digital certificate and a public
   key; the browser verifies the server through a certificate authority.
   Labelled “public-key cryptography”.
2. *Key exchange* — the browser creates a shared (“common”) key, encrypts
   it with the server’s public key and sends it; the server decrypts it
   with its private key. Labelled “public-key cryptography”.
3. *Data communication* — data is exchanged encrypted using the shared
   common key. Labelled “common-key (symmetric) cryptography”.

The stated rationale (p. 35): public-key cryptography “shares keys
safely”, common-key cryptography “exchanges large amounts of data
quickly” — security and speed from combining both.

**The book’s own caveat (p. 34, note under the table).** The exchange in
stage 2 is described as “one way a common key can be shared”, and the
note adds that current versions of TLS use Diffie–Hellman key agreement
instead. The exercises (pp. 39–40) repeat the 3-stage model without
repeating the caveat.

**Certificates and signatures (§2-1, p. 36).** A technology table maps:
encryption → content cannot be read by third parties; digital signature
→ detects tampering/impersonation and gives non-repudiation; digital
certificate → verifies the communication partner is authentic; MFA →
blocks unauthorised logins (the rest of §2-1 is mostly MFA). A sidebar
(p. 34) notes the direction reversal: with a signature the private key
signs and the public key verifies.

**Network layer (§2-2, pp. 42–43).** Defense in depth in four layers:
firewall at network entry, VPN encryption on the communication path,
DMZ placement for public servers, endpoint protection. VPN is defined
as an encrypted tunnel; no TLS handshake content.

## Three-way check: book vs RFC 8446 vs MDN / NIST

| Topic | Book (§2-1 / §3-2) | RFC 8446 (verified earlier) | MDN / NIST |
|---|---|---|---|
| HTTPS purpose | Encryption + tamper detection + partner verification (p. 34) | Same three properties, §1 | MDN: encrypted, tamper-evident, authenticated (TLS page). NIST SP 800-52r2 §2: confidentiality, integrity, authentication. |
| Who speaks first | Server sends certificate first (stage 1) | Client speaks first with plaintext ClientHello; ServerHello is the last plaintext message, §2 Fig. 1 | MDN lists abstract agreements, no message order on the fetched pages |
| Key establishment | Client generates common key, encrypts it to server’s public key (stage 2) — *with* the p. 34 note that current TLS uses Diffie–Hellman agreement instead | Ephemeral (EC)DHE key agreement from both sides’ key_shares; secrets via HKDF, §1.2, §7.1; static RSA key transport removed | NIST §3.3.1: prefer ephemeral — DHE/ECDHE provide forward secrecy; TLS 1.3 only AEAD suites (§3.3.1.2). MDN: TLS 1.3 current/most widely used |
| Certificates | Server certificate verified “through a CA” (p. 34); “a CA vouches that a site is genuine” (p. 36) | Certificate chain inside the handshake, encrypted after ServerHello; CertificateVerify proves live possession of the private key, §4.4.2–4.4.3 | NIST §4.5: path validation, name match, terminate on failure. MDN: certificate binds public key to domain name |
| Tamper detection | Attributed generally to digital signatures (p. 36 table) | Record integrity via AEAD; handshake integrity via Finished over the transcript hash, §4.4.4, §5.2 | MDN: attackers cannot secretly modify data without detection |
| Naming | “SSL/TLS encryption” (§3-2 answers, pp. 65, 67) | TLS 1.3 supersedes earlier versions; SSL is the predecessor family | MDN: TLS 1.0/1.1 no longer to be used; “SSL/TLS” is legacy colloquial naming |

## Discrepancies / simplifications to know about (and how Secured handles them)

1. **Stage 2 is RSA-style key transport, not TLS 1.3.** The book says so
   itself (p. 34 note). Secured’s handshake room already teaches the
   TLS 1.3 flow (both sides contribute ephemeral shares; nothing is
   “sent” as a ready-made session key), so no correction was needed — a
   new footnote now bridges the two for students who meet the shorthand
   in class.
2. **No ClientHello/ServerHello negotiation in the book model.**
   Secured keeps its plaintext-first-steps emphasis (Channel + Handshake
   steps 1–2); the References claim table now records the difference.
3. **“Through a CA” is shorthand.** TLS 1.3 validation is a chain to a
   pre-stored trust anchor plus name/date checks (RFC 5280 §6), and
   live key possession is proven separately by CertificateVerify —
   exactly what Secured’s Identity room teaches.
4. **“SSL/TLS” (§3-2) is legacy naming.** Secured says TLS throughout;
   the References page now notes the textbook’s wording with its page
   references.
5. **Nothing in §2-2/§2-3 changes the exhibition.** Firewall/VPN/DMZ and
   incident response are neighbouring topics; they are recorded here so
   the extraction scope is auditable, and deliberately not added to the
   exhibition rooms.

## Trusted sources actually fetched for this cross-check

- MDN — *Transport Layer Security (TLS)*,
  https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Transport_Layer_Security
- MDN — *Glossary: HTTPS*,
  https://developer.mozilla.org/en-US/docs/Glossary/HTTPS
- NIST SP 800-52 Rev. 2, *Guidelines for the Selection, Configuration,
  and Use of Transport Layer Security (TLS) Implementations* (Aug 2019),
  DOI 10.6028/NIST.SP.800-52r2 — configuration guidance (TLS 1.3 support
  required by 2024-01-01 for US federal systems; ephemeral/AEAD suite
  preferences; certificate path + name validation). The protocol itself
  remains defined by RFC 8446, not by NIST.
- RFC 8446 and RFC 5280 — as cited on the site’s References page.
