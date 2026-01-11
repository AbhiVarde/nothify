import { account } from "./appwrite";
import { OAuthProvider } from "appwrite";

export class AuthService {
  async getCurrentUser() {
    try {
      return await account.get();
    } catch {
      return null;
    }
  }

  async getGitHubToken() {
    try {
      const session = await account.getSession("current");
      return session.providerAccessToken;
    } catch (error) {
      console.error("Error getting GitHub token:", error);
      return null;
    }
  }

  async loginWithGitHub() {
    try {
      account.createOAuth2Session(
        OAuthProvider.Github,
        `${window.location.origin}/`,
        `${window.location.origin}/`,
        ["repo"]
      );
    } catch (error) {
      console.error("GitHub login error:", error);
      throw error;
    }
  }

  async logout() {
    try {
      await account.deleteSession("current");
    } catch (error) {
      console.error("Logout error:", error);
    }
  }

  async handleOAuthCallback(userId, secret) {
    try {
      const user = await account.get();

      await account.updatePrefs({
        ...user.prefs,
        authMethod: "github",
      });

      return user;
    } catch (error) {
      console.error("OAuth callback error:", error);
      throw error;
    }
  }
}

export const authService = new AuthService();
