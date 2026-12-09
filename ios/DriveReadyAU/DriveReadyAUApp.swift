import SwiftUI
import UIKit

final class AppDelegate: NSObject, UIApplicationDelegate {
    static var gameActive = false

    func application(_ application: UIApplication, supportedInterfaceOrientationsFor window: UIWindow?) -> UIInterfaceOrientationMask {
        Self.gameActive ? .landscape : .allButUpsideDown
    }
}

@main
struct DriveReadyAUApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var appDelegate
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
    @State private var gameActive = false

    var body: some View {
        ZStack(alignment: .bottomTrailing) {
            WebContainerView(
                url: URL(string: "https://drivereadyau.netlify.app")!,
                storeKit: storeKit,
                onOpenPaywall: { showNativePaywall = true },
                onGameMode: { gameActive = $0 }
            )
            .ignoresSafeArea(.container, edges: gameActive ? .all : .bottom)
        }
        .background(Color(red: 11/255, green: 18/255, blue: 32/255))
        .statusBarHidden(gameActive)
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
