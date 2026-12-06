import SwiftUI

@main
struct DriveReadyAUApp: App {
    @StateObject private var storeKit = StoreKitManager()

    var body: some Scene {
        WindowGroup {
            ContentView()
                .environmentObject(storeKit)
                .preferredColorScheme(.dark)
        }
    }
}

struct ContentView: View {
    @EnvironmentObject private var storeKit: StoreKitManager
    @State private var showNativePaywall = false

    var body: some View {
        ZStack(alignment: .bottomTrailing) {
            WebContainerView(
                url: URL(string: "https://drivereadyau.netlify.app")!,
                storeKit: storeKit,
                onOpenPaywall: { showNativePaywall = true }
            )
            .ignoresSafeArea(.container, edges: .bottom)
        }
        .background(Color(red: 11/255, green: 18/255, blue: 32/255))
        .sheet(isPresented: $showNativePaywall) {
            SubscriptionSheetView()
                .environmentObject(storeKit)
        }
        .task {
            await storeKit.loadProducts()
            await storeKit.refreshEntitlements()
        }
    }
}
