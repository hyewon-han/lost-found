import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "../firebase";

const ALLOWED_DOMAIN = "inchang.hs.kr";

export default function LoginScreen({ onError, errorMessage }) {
  const handleLogin = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const email = result.user.email;
      if (!email.endsWith(`@${ALLOWED_DOMAIN}`)) {
        await auth.signOut();
        onError(
          `인창고등학교 계정(@${ALLOWED_DOMAIN})으로만 로그인할 수 있습니다.`,
        );
      }
    } catch (e) {
      if (e.code !== "auth/popup-closed-by-user") {
        onError(`로그인 오류: ${e.code}`);
      }
    }
  };

  return (
    <div className="login-screen">
      <div className="login-card">
        <div className="login-icon">📦</div>
        <h1 className="login-title">인창고 분실물 센터</h1>
        <p className="login-subtitle">인창고등학교</p>
        <p className="login-desc">학교 Google 계정으로 로그인하세요</p>
        <button className="btn-google" onClick={handleLogin}>
          <img
            src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
            alt="Google"
            width={20}
            height={20}
          />
          Google 계정으로 로그인
        </button>
        {errorMessage && <p className="login-error">{errorMessage}</p>}
        <p className="login-notice">@{ALLOWED_DOMAIN} 계정만 허용됩니다.</p>
      </div>
    </div>
  );
}
