// Deck Lab share extension (M6b, REQ-IMP-05).
// Takes the shared text or web link, turns it into decklab://import?text=… or ?url=…, and opens the app.
// The app's platform/share.js reads that link (Capacitor's appUrlOpen event is held until the page listens).
// No App Group needed (D-25). If the app can't be opened, the deck is copied and the user is told to paste it.

import UIKit
import UniformTypeIdentifiers

final class ShareViewController: UIViewController {
    private var handled = false

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .clear
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        guard !handled else { return }
        handled = true
        Task { @MainActor in await self.handleShare() }
    }

    // MARK: - Reading what was shared

    private func handleShare() async {
        let (text, link) = await readShared()
        guard let payload = ShareViewController.choosePayload(text: text, link: link) else {
            finish(message: "Deck Lab didn't find any text or link to import.")
            return
        }
        guard let url = ShareViewController.importURL(for: payload) else {
            finish(message: "That deck is too large to share. Copy it and paste it in Deck Lab.")
            return
        }
        if openContainingApp(url) {
            extensionContext?.completeRequest(returningItems: nil, completionHandler: nil)
        } else {
            UIPasteboard.general.string = payload.value
            finish(message: "Couldn't open Deck Lab. The deck was copied: open Deck Lab and paste it.")
        }
    }

    private func readShared() async -> (String?, URL?) {
        var text: String?
        var link: URL?
        let items = (extensionContext?.inputItems as? [NSExtensionItem]) ?? []
        for item in items {
            for provider in item.attachments ?? [] {
                if link == nil, provider.hasItemConformingToTypeIdentifier(UTType.url.identifier),
                   let value = try? await provider.loadItem(forTypeIdentifier: UTType.url.identifier) {
                    if let u = value as? URL ?? (value as? String).flatMap(URL.init(string:)) {
                        if u.isFileURL { if text == nil { text = try? String(contentsOf: u, encoding: .utf8) } }
                        else { link = u }
                    }
                }
                if text == nil, provider.hasItemConformingToTypeIdentifier(UTType.plainText.identifier),
                   let value = try? await provider.loadItem(forTypeIdentifier: UTType.plainText.identifier) {
                    if let s = value as? String { text = s }
                    else if let d = value as? Data { text = String(data: d, encoding: .utf8) }
                    else if let u = value as? URL, u.isFileURL { text = try? String(contentsOf: u, encoding: .utf8) }
                }
            }
            if text == nil, let s = item.attributedContentText?.string, !s.isEmpty { text = s }
        }
        return (text, link)
    }

    // MARK: - Pure helpers (kept static so the rules are easy to read)

    struct Payload { let key: String; let value: String }

    /// A multi-line text is a decklist and wins. Otherwise a web link wins (Safari also sends the page title as text).
    /// A single line that is itself a link is treated as a link.
    static func choosePayload(text: String?, link: URL?) -> Payload? {
        let t = text?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        let lines = t.split(whereSeparator: \.isNewline).count
        if lines >= 3 { return Payload(key: "text", value: t) }
        if let link = link, let s = link.scheme?.lowercased(), s == "http" || s == "https" { return Payload(key: "url", value: link.absoluteString) }
        if let u = URL(string: t), let s = u.scheme?.lowercased(), s == "http" || s == "https", !t.contains(" ") { return Payload(key: "url", value: t) }
        return t.isEmpty ? nil : Payload(key: "text", value: t)
    }

    /// decklab://import?text=… ; "+" is escaped because the page's URLSearchParams reads "+" as a space.
    static func importURL(for payload: Payload) -> URL? {
        var c = URLComponents()
        c.scheme = "decklab"
        c.host = "import"
        c.queryItems = [URLQueryItem(name: payload.key, value: payload.value)]
        c.percentEncodedQuery = c.percentEncodedQuery?.replacingOccurrences(of: "+", with: "%2B")
        guard let url = c.url, url.absoluteString.utf8.count <= 60_000 else { return nil }
        return url
    }

    // MARK: - Opening the app

    /// Share extensions have no official "open my app" call; walk the responder chain to the host UIApplication
    /// and call -openURL:options:completionHandler: (the old -openURL: stopped working in iOS 18).
    private func openContainingApp(_ url: URL) -> Bool {
        let selector = NSSelectorFromString("openURL:options:completionHandler:")
        var responder: UIResponder? = self
        while let current = responder {
            if let app = current as? UIApplication, app.responds(to: selector) {
                typealias OpenURL = @convention(c) (AnyObject, Selector, NSURL, NSDictionary, (@convention(block) (Bool) -> Void)?) -> Void
                let open = unsafeBitCast(app.method(for: selector), to: OpenURL.self)
                open(app, selector, url as NSURL, NSDictionary(), nil)
                return true
            }
            responder = current.next
        }
        return false
    }

    private func finish(message: String) {
        let alert = UIAlertController(title: "Deck Lab", message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default) { [weak self] _ in
            self?.extensionContext?.completeRequest(returningItems: nil, completionHandler: nil)
        })
        present(alert, animated: true)
    }
}
