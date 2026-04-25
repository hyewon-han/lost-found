import { useState } from "react";
import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "../firebase";

const ALLOWED_DOMAIN = "inchang.hs.kr";

function isInAppBrowser() {
  const ua = navigator.userAgent || '';
  // KakaoTalk uses SFSafariViewController/Chrome Custom Tabs — Google login works there
  return /NAVER|Line|Instagram|FBAN|FBAV|Twitter|Snapchat/i.test(ua)
    || (ua.includes('wv') && /Android/i.test(ua));
}

export default function LoginScreen({ onError, errorMessage }) {
  const inApp = isInAppBrowser();
  const [copied, setCopied] = useState(false);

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

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard API unavailable — user can copy manually from the URL box
    }
  };

  return (
    <div className="login-screen">
      <div className="login-card">
        <div className="login-icon">📦</div>
        <h1 className="login-title">인창고 분실물 센터</h1>
        <p className="login-subtitle">인창고등학교</p>

        {inApp ? (
          <div className="inapp-warning">
            <p className="inapp-warning-title">⚠️ 외부 브라우저에서 열어주세요</p>
            <p className="inapp-warning-desc">
              앱 내 브라우저에서는 Google 로그인이 차단됩니다.<br />
              아래 주소를 복사한 뒤 Chrome 또는 Safari에서 열어주세요.
            </p>
            <div className="inapp-url-box">
              <span className="inapp-url-text">{window.location.href}</span>
            </div>
            <button className="btn-open-browser" onClick={copyUrl}>
              {copied ? '✅ 복사됨' : '🔗 주소 복사'}
            </button>
            <p className="inapp-hint">
              또는 앱 상단 메뉴(···)에서<br />
              <b>"다른 브라우저로 열기"</b>를 선택하세요.
            </p>
          </div>
        ) : (
          <>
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
          </>
        )}
      </div>
    </div>
  );
}
