import Foundation
import StoreKit
import UIKit

@MainActor
final class StoreKitManager: ObservableObject {
    static let productIds: [String] = [
        "au.driveready.student.monthly",
        "au.driveready.student.quarterly",
        "au.driveready.trainer.monthly",
        "au.driveready.trainer.school.monthly",
    ]

    @Published var products: [Product] = []
    @Published var activeProductIds: Set<String> = []
    @Published var latestTransaction: Transaction?
    @Published var latestJws: String?
    @Published var isBusy = false
    @Published var statusMessage: String?

    var onVerifiedTransaction: ((Transaction, String) -> Void)?
    var onStatusUpdate: ((String, Bool) -> Void)?

    private var updatesTask: Task<Void, Never>?

    init() {
        updatesTask = listenForTransactionUpdates()
    }

    deinit {
        updatesTask?.cancel()
    }

    func loadProducts() async {
        do {
            let loaded = try await Product.products(for: Self.productIds)
            self.products = loaded.sorted { $0.price < $1.price }
        } catch {
            self.statusMessage = "Unable to load App Store plans: \(error.localizedDescription)"
        }
    }

    func purchase(productId: String) async {
        if products.isEmpty {
            await loadProducts()
        }
        guard let product = products.first(where: { $0.id == productId }) else {
            statusMessage = "Subscription plan not found in App Store Connect."
            return
        }
        await purchase(product: product)
    }

    func purchase(product: Product) async {
        isBusy = true
        statusMessage = nil
        defer { isBusy = false }

        do {
            let result = try await product.purchase()
            switch result {
            case .success(let verification):
                let transaction = try checkVerified(verification)
                let jws = verification.jwsRepresentation
                latestTransaction = transaction
                latestJws = jws
                activeProductIds.insert(transaction.productID)
                await transaction.finish()
                onVerifiedTransaction?(transaction, jws)
                statusMessage = "Apple ID / App Store payment confirmed! Full access unlocked."
                onStatusUpdate?("Apple ID subscription confirmed! Full access unlocked.", true)
            case .userCancelled:
                statusMessage = "Apple ID purchase cancelled."
                onStatusUpdate?("Apple ID purchase cancelled.", false)
            case .pending:
                statusMessage = "Purchase pending Apple ID approval (e.g. Ask to Buy)."
                onStatusUpdate?("Purchase pending Apple ID approval.", false)
            @unknown default:
                statusMessage = "Unknown purchase status."
                onStatusUpdate?("Unknown Apple ID purchase status.", false)
            }
        } catch {
            statusMessage = "Purchase failed: \(error.localizedDescription)"
            onStatusUpdate?("Apple ID purchase failed: \(error.localizedDescription)", false)
        }
    }

    func refreshEntitlements() async {
        var active: Set<String> = []
        for await result in Transaction.currentEntitlements {
            if case .verified(let transaction) = result,
               transaction.revocationDate == nil {
                active.insert(transaction.productID)
                latestTransaction = transaction
                latestJws = result.jwsRepresentation
                onVerifiedTransaction?(transaction, result.jwsRepresentation)
            }
        }
        activeProductIds = active
    }

    func restorePurchases() async {
        isBusy = true
        defer { isBusy = false }
        do {
            try await AppStore.sync()
            await refreshEntitlements()
            statusMessage = activeProductIds.isEmpty
                ? "No active App Store subscriptions found to restore."
                : "Subscription restored and unlocked!"
        } catch {
            statusMessage = "Restore failed: \(error.localizedDescription)"
        }
    }

    func showManageSubscriptions() async {
        guard let windowScene = UIApplication.shared.connectedScenes
            .compactMap({ $0 as? UIWindowScene })
            .first else {
            return
        }
        do {
            try await AppStore.showManageSubscriptions(in: windowScene)
            await refreshEntitlements()
        } catch {
            statusMessage = "Open Settings > Apple Account > Subscriptions to manage renewal."
        }
    }

    private func listenForTransactionUpdates() -> Task<Void, Never> {
        Task.detached { [weak self] in
            for await verification in Transaction.updates {
                guard let self else { return }
                if case .verified(let transaction) = verification {
                    await transaction.finish()
                    await MainActor.run {
                        if transaction.revocationDate == nil {
                            self.activeProductIds.insert(transaction.productID)
                            self.latestTransaction = transaction
                            self.latestJws = verification.jwsRepresentation
                            self.onVerifiedTransaction?(transaction, verification.jwsRepresentation)
                        } else {
                            self.activeProductIds.remove(transaction.productID)
                        }
                    }
                }
            }
        }
    }

    private func checkVerified<T>(_ result: VerificationResult<T>) throws -> T {
        switch result {
        case .unverified(_, let error):
            throw error
        case .verified(let safe):
            return safe
        }
    }
}
