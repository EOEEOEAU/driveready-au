import SafariServices
import AVFoundation
import StoreKit
import SwiftUI
import UIKit
import WebKit

struct WebContainerView: UIViewRepresentable {
    let url: URL
    @ObservedObject var storeKit: StoreKitManager
    let onOpenPaywall: () -> Void
    let onGameMode: (Bool) -> Void

    func makeCoordinator() -> Coordinator {
        Coordinator(storeKit: storeKit, onOpenPaywall: onOpenPaywall, onGameMode: onGameMode)
    }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.userContentController.add(context.coordinator, name: "storeKit")
        config.userContentController.add(context.coordinator, name: "appleAuth")
        config.userContentController.add(context.coordinator, name: "gameMode")
        config.userContentController.add(context.coordinator, name: "trainerVoice")

        let webView = WKWebView(frame: .zero, configuration: config)
        webView.isOpaque = false
        webView.backgroundColor = UIColor(red: 11/255, green: 18/255, blue: 32/255, alpha: 1)
        webView.scrollView.backgroundColor = webView.backgroundColor
        webView.allowsBackForwardNavigationGestures = true
        webView.navigationDelegate = context.coordinator
        webView.uiDelegate = context.coordinator

        context.coordinator.webView = webView

        storeKit.onVerifiedTransaction = { [weak coordinator = context.coordinator] tx, jws in
            coordinator?.pushEntitlementToWeb(transaction: tx, jws: jws)
        }

        storeKit.onStatusUpdate = { [weak coordinator = context.coordinator] message, ok in
            coordinator?.pushIapStatusToWeb(message: message, ok: ok)
        }

        context.coordinator.appleAuth.onAuthenticated = { [weak coordinator = context.coordinator] userId, name, email in
            coordinator?.pushAppleSignInToWeb(userId: userId, name: name, email: email)
        }
        context.coordinator.appleAuth.onDeletionAuthorized = { [weak coordinator = context.coordinator] userId, code in
            coordinator?.pushDeletionResult(["userId": userId, "authorizationCode": code])
        }
        context.coordinator.appleAuth.onError = { [weak coordinator = context.coordinator] message in
            coordinator?.pushDeletionResult(["error": message])
        }

        webView.load(URLRequest(url: url))
        return webView
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
        let storeKit: StoreKitManager
        let appleAuth = AppleSignInManager()
        let trainerSpeech = AVSpeechSynthesizer()
        let onOpenPaywall: () -> Void
        let onGameMode: (Bool) -> Void
        weak var webView: WKWebView?

        init(storeKit: StoreKitManager, onOpenPaywall: @escaping () -> Void, onGameMode: @escaping (Bool) -> Void) {
            self.storeKit = storeKit
            self.onOpenPaywall = onOpenPaywall
            self.onGameMode = onGameMode
        }

        // Grant on-device camera access cleanly inside WKWebView for Hand Gestures & Head Cam
        func webView(
            _ webView: WKWebView,
            requestMediaCapturePermissionFor origin: WKSecurityOrigin,
            initiatedByFrame frame: WKFrameInfo,
            type: WKMediaCaptureType,
            decisionHandler: @escaping (WKPermissionDecision) -> Void
        ) {
            if origin.host.contains("drivereadyau.netlify.app") || origin.host.contains("driveready") {
                decisionHandler(.grant)
            } else {
                decisionHandler(.prompt)
            }
        }

        // Open external Apple Subscriptions or Google OAuth outside embedded WebView when required
        func webView(
            _ webView: WKWebView,
            decidePolicyFor navigationAction: WKNavigationAction,
            decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
        ) {
            if let targetUrl = navigationAction.request.url,
               let host = targetUrl.host?.lowercased() {
                if host.contains("apps.apple.com") {
                    UIApplication.shared.open(targetUrl)
                    decisionHandler(.cancel)
                    return
                }
                if host.contains("accounts.google.com") {
                    if let rootVC = UIApplication.shared.connectedScenes
                        .compactMap({ $0 as? UIWindowScene })
                        .flatMap({ $0.windows })
                        .first(where: { $0.isKeyWindow })?.rootViewController {
                        let safari = SFSafariViewController(url: targetUrl)
                        rootVC.present(safari, animated: true)
                    } else {
                        UIApplication.shared.open(targetUrl)
                    }
                    decisionHandler(.cancel)
                    return
                }
            }
            decisionHandler(.allow)
        }

        // Auto-sync any active Apple ID subscription as soon as WKWebView finishes loading a page
        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            Task { @MainActor in
                await storeKit.refreshEntitlements()
            }
        }

        func userContentController(
            _ userContentController: WKUserContentController,
            didReceive message: WKScriptMessage
        ) {
            guard message.frameInfo.isMainFrame,
                  message.frameInfo.securityOrigin.protocol == "https",
                  message.frameInfo.securityOrigin.host == "drivereadyau.netlify.app" else { return }
            if message.name == "trainerVoice",
               let body = message.body as? [String: Any],
               let text = body["text"] as? String {
                DispatchQueue.main.async { [weak self] in
                    guard let self else { return }
                    self.trainerSpeech.stopSpeaking(at: .immediate)
                    guard !text.isEmpty else { return }
                    try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default, options: [.mixWithOthers])
                    try? AVAudioSession.sharedInstance().setActive(true)
                    let instruction = AVSpeechUtterance(string: text)
                    instruction.voice = AVSpeechSynthesisVoice(language: "en-AU")
                    instruction.rate = AVSpeechUtteranceDefaultSpeechRate * 0.95
                    self.trainerSpeech.speak(instruction)
                }
                return
            }
            if message.name == "gameMode",
               let body = message.body as? [String: Any],
               let active = body["active"] as? Bool {
                DispatchQueue.main.async { [weak self] in
                    guard let self, let scene = self.webView?.window?.windowScene else { return }
                    AppDelegate.gameActive = active
                    if active {
                        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default, options: [.mixWithOthers])
                        try? AVAudioSession.sharedInstance().setActive(true)
                    } else {
                        self.trainerSpeech.stopSpeaking(at: .immediate)
                    }
                    self.onGameMode(active)
                    scene.keyWindow?.rootViewController?.setNeedsUpdateOfSupportedInterfaceOrientations()
                    scene.requestGeometryUpdate(.iOS(interfaceOrientations: active ? .landscape : .portrait))
                }
                return
            }
            if message.name == "appleAuth" {
                let body = message.body as? [String: Any]
                Task { @MainActor in
                    if body?["action"] as? String == "deleteAccount",
                       let userId = body?["userId"] as? String {
                        appleAuth.authorizeDeletion(userId: userId)
                    } else {
                        appleAuth.startSignIn()
                    }
                }
                return
            }

            guard message.name == "storeKit",
                  let body = message.body as? [String: Any],
                  let action = body["action"] as? String else {
                return
            }

            Task { @MainActor in
                switch action {
                case "purchase":
                    if let productId = body["productId"] as? String {
                        await storeKit.purchase(productId: productId)
                    } else {
                        onOpenPaywall()
                    }
                case "sync":
                    await storeKit.refreshEntitlements()
                case "manageSubscriptions":
                    await storeKit.showManageSubscriptions()
                case "restore":
                    await storeKit.restorePurchases()
                default:
                    break
                }
            }
        }

        func pushIapStatusToWeb(message: String, ok: Bool) {
            let escaped = message
                .replacingOccurrences(of: "\\", with: "\\\\")
                .replacingOccurrences(of: "'", with: "\\'")
                .replacingOccurrences(of: "\n", with: " ")
            let js = """
            if (window.__drivereadyIosIapStatusCallback) {
              window.__drivereadyIosIapStatusCallback({ ok: \(ok ? "true" : "false"), message: '\(escaped)' });
            }
            """
            DispatchQueue.main.async { [weak self] in
                self?.webView?.evaluateJavaScript(js, completionHandler: nil)
            }
        }

        func pushDeletionResult(_ payload: [String: String]) {
            guard let data = try? JSONSerialization.data(withJSONObject: payload),
                  let json = String(data: data, encoding: .utf8) else { return }
            DispatchQueue.main.async { [weak self] in
                self?.webView?.evaluateJavaScript("window.__drivereadyAccountDeletionCallback?.(\(json));", completionHandler: nil)
            }
        }

        func pushEntitlementToWeb(transaction: StoreKit.Transaction, jws: String) {
            let txId = String(transaction.id)
            let productId = transaction.productID
            let escapedJws = jws.replacingOccurrences(of: "'", with: "")
            let js = """
            if (window.__drivereadyIosEntitlementCallback) {
              window.__drivereadyIosEntitlementCallback({
                transactionId: '\(txId)',
                productId: '\(productId)',
                jwsRepresentation: '\(escapedJws)'
              });
            }
            """
            DispatchQueue.main.async { [weak self] in
                self?.webView?.evaluateJavaScript(js, completionHandler: nil)
            }
        }

        func pushAppleSignInToWeb(userId: String, name: String, email: String) {
            let safeName = name.replacingOccurrences(of: "'", with: "")
            let safeEmail = email.replacingOccurrences(of: "'", with: "")
            let safeId = userId.replacingOccurrences(of: "'", with: "")
            let js = """
            if (window.__drivereadyIosAppleSignInCallback) {
              window.__drivereadyIosAppleSignInCallback({
                userId: '\(safeId)',
                name: '\(safeName)',
                email: '\(safeEmail)'
              });
            }
            """
            DispatchQueue.main.async { [weak self] in
                self?.webView?.evaluateJavaScript(js, completionHandler: nil)
            }
        }
    }
}
