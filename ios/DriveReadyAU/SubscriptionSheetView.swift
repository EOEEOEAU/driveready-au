import SwiftUI
import StoreKit

struct SubscriptionSheetView: View {
    @EnvironmentObject private var storeKit: StoreKitManager
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 16) {
                    VStack(spacing: 8) {
                        Text("L")
                            .font(.system(size: 34, weight: .black))
                            .foregroundStyle(.black)
                            .frame(width: 64, height: 64)
                            .background(Color(red: 250/255, green: 204/255, blue: 21/255))
                            .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))

                        Text("DriveReady AU Pro")
                            .font(.title2.bold())
                            .foregroundStyle(.white)

                        Text("Unlimited AU Road Rules, Official State Mocks, 2D Cockpit Driving Simulator & Trainer Tools.")
                            .font(.footnote)
                            .multilineTextAlignment(.center)
                            .foregroundStyle(.secondary)
                    }
                    .padding(.top, 8)

                    if let status = storeKit.statusMessage {
                        Text(status)
                            .font(.caption.bold())
                            .foregroundStyle(.yellow)
                            .padding(10)
                            .frame(maxWidth: .infinity)
                            .background(Color.yellow.opacity(0.12))
                            .clipShape(RoundedRectangle(cornerRadius: 12))
                    }

                    ForEach(storeKit.products, id: \.id) { product in
                        let isOwned = storeKit.activeProductIds.contains(product.id)
                        VStack(alignment: .leading, spacing: 8) {
                            HStack {
                                VStack(alignment: .leading, spacing: 2) {
                                    Text(product.displayName)
                                        .font(.headline)
                                        .foregroundStyle(.white)
                                    Text(product.description)
                                        .font(.caption)
                                        .foregroundStyle(.secondary)
                                }
                                Spacer()
                                Text(product.displayPrice)
                                    .font(.headline.monospacedDigit())
                                    .foregroundStyle(.yellow)
                            }

                            Button {
                                Task { await storeKit.purchase(product: product) }
                            } label: {
                                Text(isOwned ? "Active Plan" : "Subscribe with Apple Pay")
                                    .font(.subheadline.bold())
                                    .frame(maxWidth: .infinity)
                                    .padding(.vertical, 10)
                            }
                            .buttonStyle(.borderedProminent)
                            .tint(isOwned ? .green : .yellow)
                            .foregroundStyle(.black)
                            .disabled(storeKit.isBusy || isOwned)
                        }
                        .padding(14)
                        .background(Color.white.opacity(0.06))
                        .clipShape(RoundedRectangle(cornerRadius: 16))
                    }

                    HStack(spacing: 12) {
                        Button("Restore Purchases") {
                            Task { await storeKit.restorePurchases() }
                        }
                        .font(.caption.bold())

                        Text("·").foregroundStyle(.secondary)

                        Button("Manage Renewal") {
                            Task { await storeKit.showManageSubscriptions() }
                        }
                        .font(.caption.bold())

                        Text("·").foregroundStyle(.secondary)

                        Link(
                            "Privacy & Terms",
                            destination: URL(string: "https://drivereadyau.netlify.app/privacy")!
                        )
                        .font(.caption.bold())
                    }
                    .padding(.top, 6)

                    Text("Payment is charged to your Apple Account upon confirmation. Subscriptions automatically renew unless cancelled at least 24 hours before the end of the current period. Manage or cancel anytime in Apple Account Settings.")
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                        .multilineTextAlignment(.center)
                        .padding(.horizontal)
                }
                .padding()
            }
            .background(Color(red: 11/255, green: 18/255, blue: 32/255).ignoresSafeArea())
            .navigationTitle("Subscriptions")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("Done") { dismiss() }
                }
            }
        }
    }
}
