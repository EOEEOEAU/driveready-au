import AuthenticationServices
import Foundation
import UIKit

@MainActor
final class AppleSignInManager: NSObject, ObservableObject,
    ASAuthorizationControllerDelegate,
    ASAuthorizationControllerPresentationContextProviding
{
    var onAuthenticated: ((String, String, String) -> Void)?
    var onError: ((String) -> Void)?
    var onDeletionAuthorized: ((String, String) -> Void)?
    private var deletionUserId: String?

    func authorizeDeletion(userId: String) {
        deletionUserId = userId
        performAuthorization()
    }

    func startSignIn() {
        deletionUserId = nil
        performAuthorization()
    }

    private func performAuthorization() {
        let provider = ASAuthorizationAppleIDProvider()
        let request = provider.createRequest()
        request.requestedScopes = [.fullName, .email]

        let controller = ASAuthorizationController(authorizationRequests: [request])
        controller.delegate = self
        controller.presentationContextProvider = self
        controller.performRequests()
    }

    nonisolated func presentationAnchor(
        for controller: ASAuthorizationController
    ) -> ASPresentationAnchor {
        MainActor.assumeIsolated {
            UIApplication.shared.connectedScenes
                .compactMap { $0 as? UIWindowScene }
                .flatMap { $0.windows }
                .first { $0.isKeyWindow } ?? UIWindow()
        }
    }

    nonisolated func authorizationController(
        controller: ASAuthorizationController,
        didCompleteWithAuthorization authorization: ASAuthorization
    ) {
        guard let credential = authorization.credential as? ASAuthorizationAppleIDCredential else {
            return
        }
        let userId = credential.user
        let fullName = [
            credential.fullName?.givenName,
            credential.fullName?.familyName,
        ]
        .compactMap { $0 }
        .joined(separator: " ")
        let name = fullName.isEmpty ? "Apple User" : fullName
        let email = credential.email ?? "\(userId)@privaterelay.appleid.com"

        Task { @MainActor in
            if let expectedUserId = self.deletionUserId {
                self.deletionUserId = nil
                guard expectedUserId == userId,
                      let codeData = credential.authorizationCode,
                      let code = String(data: codeData, encoding: .utf8) else {
                    self.onError?("Please authorize deletion with the Apple Account used to create this account.")
                    return
                }
                self.onDeletionAuthorized?(userId, code)
                return
            }
            self.onAuthenticated?(userId, name, email)
        }
    }

    nonisolated func authorizationController(
        controller: ASAuthorizationController,
        didCompleteWithError error: Error
    ) {
        Task { @MainActor in
            self.onError?(error.localizedDescription)
        }
    }
}
