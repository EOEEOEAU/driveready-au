import SwiftUI
import WebKit
import StoreKit

struct WebContainerView: UIViewRepresentable {
    let url: URL
    @ObservedObject var storeKit: StoreKitManager
    let onOpenPaywall: () -> Void

    func makeCoordinator() -> Coordinator {
        Coordinator(storeKit: storeKit, onOpenPaywall: onOpenPaywall)
    }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.userContentController.add(context.coordinator, name: "storeKit")

        let webView = WKWebView(frame: .zero, configuration: config)
        webView.isOpaque = false
        webView.backgroundColor = UIColor(red: 11/255, green: 18/255, blue: 32/255, alpha: 1)
        webView.scrollView.backgroundColor = webView.backgroundColor
        webView.navigationDelegate = context.coordinator

        context.coordinator.webView = webView
        storeKit.onVerifiedTransaction = { [weak coordinator = context.coordinator] tx, jws in
            coordinator?.pushEntitlementToWeb(transaction: tx, jws: jws)
        }

        webView.load(URLRequest(url: url))
        return webView
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    final class Coordinator: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
        let storeKit: StoreKitManager
        let onOpenPaywall: () -> Void
        weak var webView: WKWebView?

        init(storeKit: StoreKitManager, onOpenPaywall: @escaping () -> Void) {
            self.storeKit = storeKit
            self.onOpenPaywall = onOpenPaywall
        }

        func userContentController(
            _ userContentController: WKUserContentController,
            didReceive message: WKScriptMessage
        ) {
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
                case "manageSubscriptions":
                    await storeKit.showManageSubscriptions()
                case "restore":
                    await storeKit.restorePurchases()
                default:
                    break
                }
            }
        }

        func pushEntitlementToWeb(transaction: Transaction, jws: String) {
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
    }
}
