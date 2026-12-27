# 🚀 EduGenie AI Launch Checklist (Website + Play Store + App Store)

Simple Hinglish guide. Upar se neeche order me karo. Har step ke saath ✅ lagate jao.

> **Rule:** Passwords, API keys aur store accounts sirf tum khud daaloge. Kisi ko (Claude ko bhi) password mat bhejna.
> Jo keys browser me jaati hain (`VITE_...`) wo public hoti hain, safe hai. `service_role` key aur `OPENROUTER_API_KEY` kabhi frontend ya GitHub me mat daalna.

---

## Part 0: Ek baar ki tayyari (laptop pe)

1. Node.js **22 ya usse naya** install karo (https://nodejs.org). Check: `node -v`
2. Repo clone karo aur install:
   ```bash
   git clone https://github.com/SATYA-ROY-67/EduGenie-AI.git
   cd EduGenie-AI
   npm install
   ```
3. Supabase CLI (functions deploy ke liye): `npm i -g supabase` phir `supabase login` (browser me login hoga).
4. Project link karo: `supabase link --project-ref djaovxtfbrjhfkkdsuiu`

---

## Part 1: Supabase backend setup (sabse pehle yahi)

Dashboard: https://supabase.com/dashboard/project/djaovxtfbrjhfkkdsuiu

### 1.1 Database SQL (order important hai)
SQL Editor → New query → file ka pura content paste → **Run**. Ek ek karke:
1. `supabase/migrations/20261202000000_auth_daily_limits.sql` (login + daily limit tables)
2. `supabase/migrations/20261202010000_daily_quiz_study_plan.sql` (quiz + study plan tables)
3. `supabase/migrations/20261226000000_raise_free_daily_limit.sql` (free limit 50 messages/day)
4. `supabase/migrations/20261227000000_demo_usage.sql` (bina login wale demo ki daily limit)

Ya CLI se sab ek saath: `supabase db push`

Check: Table Editor me `plans`, `profiles`, `daily_usage`, `quiz_attempts`, `study_plans` dikhne chahiye.

### 1.2 Secrets (Edge Functions → Secrets / "Manage secrets")
| Secret | Value | Zaroori? |
|---|---|---|
| `GROQ_API_KEY` | https://console.groq.com/keys se **free** key (card nahi chahiye). Chat `openai/gpt-oss-120b`, quiz/plan `openai/gpt-oss-20b` pe chalte hain, dono ka alag ~1,000 requests/din free | ✅ Haan (free launch) |
| `OPENROUTER_API_KEY` | Baad me paid models ke liye (https://openrouter.ai/keys). `GROQ_API_KEY` set ho to Groq hi use hota hai | Baad me |
| `CHAT_MODEL` | Chat ka model badalna ho (default: Groq pe `openai/gpt-oss-120b`) | Optional |
| `STUDY_TOOLS_MODEL` | Quiz/plan ka model (default: Groq pe `openai/gpt-oss-20b`) | Optional |
| `STUDY_TOOLS_DAILY_CAP` | Free quiz/plan per din (default 15) | Optional |
| `STUDY_TOOLS_USE_CREDITS` | `true` karo jab quiz/plan ko message limit me ginna ho (abhi free hai, mat daalo) | Baad me |
| `DEMO_VISITOR_LIMIT` | `/demo` pe ek visitor ke live sawaal per din (default 3) | Optional |
| `DEMO_DAILY_LIMIT` | `/demo` pe sab visitors ke milake live sawaal per din (default 30). `0` = live AI band, sirf saved answers | Optional |
| `DEMO_MODEL` | Demo ka model (default: Groq pe `openai/gpt-oss-20b`) | Optional |
| `FREE_RETRIES` | `false` karo jab Regenerate/Edit ko limit me ginna ho (abhi free hai, mat daalo) | Baad me |

`SUPABASE_URL` aur `SUPABASE_SERVICE_ROLE_KEY` Supabase khud deta hai, unhe set nahi karna.

💡 OpenRouter pe credit limit laga do (Settings → Limits), taaki galti se bada bill na aaye.

### 1.3 Edge functions deploy
```bash
supabase functions deploy chat
supabase functions deploy study-tools
supabase functions deploy delete-account
supabase functions deploy demo-chat
```
CLI hi use karo: functions `_shared/` aur ek doosre ki files import karte hain, isliye dashboard mein ek file paste karne se kaam nahi chalega.

### 1.4 Login settings (Authentication)
1. **Authentication → URL Configuration**
   - **Site URL**: tumhari website, jaise `https://edugenie-ai.vercel.app` (Part 2 ke baad milega, tab tak `http://localhost:8080`)
   - **Redirect URLs** me ye sab add karo:
     - `https://edugenie-ai.vercel.app/**` (apna asli domain)
     - `http://localhost:8080/**`
     - `com.edugenieai.app://auth-callback` ← mobile app ka Google login isi se wapas aata hai
2. **Authentication → Providers → Email**: ON. "Confirm email" ON rakho (spam accounts kam honge).
3. **Authentication → Providers → Google**: ON karo.
   - Google Cloud Console (https://console.cloud.google.com) → naya project → **APIs & Services → OAuth consent screen** (External, app name "EduGenie AI", support email, privacy policy link `https://<domain>/privacy`) → Publish.
   - **Credentials → Create credentials → OAuth client ID → Web application**
     - Authorized redirect URI: `https://djaovxtfbrjhfkkdsuiu.supabase.co/auth/v1/callback`
   - Jo Client ID aur Client Secret mile, Supabase ke Google provider me paste karo → Save.
4. (Optional) **Authentication → Emails / SMTP**: Supabase ka free email ghante me kuch hi mails bhejta hai. Launch ke baad zyada signups hon to Resend/Brevo jaisa SMTP laga dena.

---

## Part 2: Website deploy (Vercel, free)

1. https://vercel.com → GitHub se login → **Add New → Project** → `EduGenie-AI` repo import.
2. Framework: Vite (auto). Build/Output settings `vercel.json` se apne aap aa jayenge.
3. **Environment Variables** me ye daalo (values Supabase → Project Settings → API se):
   | Name | Value |
   |---|---|
   | `VITE_SUPABASE_URL` | `https://djaovxtfbrjhfkkdsuiu.supabase.co` |
   | `VITE_SUPABASE_PUBLISHABLE_KEY` | anon / publishable key |
   | `VITE_SUPABASE_PROJECT_ID` | `djaovxtfbrjhfkkdsuiu` |
   | `VITE_SITE_URL` | tumhara live URL, jaise `https://edugenie-ai.vercel.app` |
   | `VITE_SUPPORT_EMAIL` | `satyajeetroychaudhary@gmail.com` (optional, ye default already set hai) |
4. **Deploy**. URL milte hi Part 1.4 me Site URL + Redirect URL update karo, phir Vercel me `VITE_SITE_URL` sahi karke **Redeploy**.
5. Test karo: signup, email confirm, Google login, chat, quiz, plan, `/privacy`, `/terms`, `/delete-account`, aur page refresh (404 nahi aana chahiye).
6. (Optional) Apna domain: Vercel → Settings → Domains. Domain badla to Part 1.4 aur `VITE_SITE_URL` bhi badlo.

Netlify use karna ho to `netlify.toml` ready hai; same env vars Netlify me daalo. Dono me se ek hi use karo.

📱 Website khud ek **PWA** hai: mobile Chrome me "Add to Home screen" / "Install app" se app jaisa chalega. Store approval ka wait karte hue students ko yahi link do.

---

## Part 3: Mobile app build (Capacitor)

App ID: **`com.edugenieai.app`** (store pe ek baar publish hone ke baad kabhi change nahi hota. Badalna hai to abhi `capacitor.config.ts`, `android/app/build.gradle`, iOS project, aur deep link scheme sab jagah ek saath badlo).

Har baar code badalne ke baad:
```bash
# .env me VITE_SITE_URL aur VITE_SUPPORT_EMAIL bhi daalna (app build me yahi values jaati hain)
npm run cap:sync
```
Icon ya splash badalna ho: `resources/` me nayi images daalo, phir `npm run assets:generate`.

---

## Part 4: Google Play Store (Android) – $25 ek baar

1. **Play Console account**: https://play.google.com/console → $25 fees → identity verification (PAN/Aadhaar jaisa ID, 1 se 3 din lagte hain).
   ⚠️ Naye **personal** account ko production se pehle **closed testing me 12 testers, 14 din** chalana padta hai. Isliye jaldi shuru karo aur 12 dost ready rakho.
2. **Android Studio** install karo (https://developer.android.com/studio).
3. `npm run android` → Android Studio khulega. Phone USB se lagao ya emulator chalao → ▶ Run karke test karo (Google login bhi).
4. **Release build**: Android Studio → **Build → Generate Signed App Bundle → Android App Bundle** → naya keystore banao.
   🔐 Keystore file aur uska password **safe jagah backup** karo (Google Drive + pen drive). Kho gaya to app update nahi kar paoge.
   Output: `android/app/release/app-release.aab`
5. Play Console → **Create app** → naam "EduGenie AI", App, Free.
6. **App content** bharo:
   - Privacy policy: `https://<domain>/privacy`
   - **Data safety**: Collects → Email, Name (Google login), App activity / messages (AI ke liye), Study data. Encrypted in transit: Yes. Deletion: Yes, URL `https://<domain>/delete-account`. Data sold: No.
   - Ads: No. Target audience: 13+ (agar 13 se chhote bhi select kiya to Families policy lagegi, avoid karo).
   - Content rating questionnaire bharo.
7. **Store listing**: short description, full description, icon 512×512 (`public/icons/icon-512.png`), feature graphic 1024×500, kam se kam 2 phone screenshots.
8. **Testing → Closed testing** → .aab upload → testers ki email list → 14 din chalao → phir **Production** ke liye apply.
9. Har update pe `android/app/build.gradle` me `versionCode` +1 aur `versionName` badlo.

---

## Part 5: Apple App Store (iOS) – $99 per saal

1. **Apple Developer Program**: https://developer.apple.com/programs → $99/saal. Individual account chalega.
2. **Mac chahiye** (Xcode sirf Mac pe chalta hai). Mac nahi hai to options:
   - Kisi dost ka Mac kuch ghante ke liye, ya cloud Mac (MacinCloud ~$1/hr),
   - Ya cloud build service: **Ionic Appflow** ya **Codemagic** (free tier) jo GitHub se iOS build bana ke App Store Connect pe bhej deta hai.
3. Mac pe: `npm install` → `npm run ios` → Xcode khulega.
   - **Signing & Capabilities** → apni Team select karo, Bundle Identifier `com.edugenieai.app`.
   - Simulator/iPhone pe Run karke test karo (Google login bhi).
4. App Store Connect (https://appstoreconnect.apple.com) → **My Apps → + New App** → bundle id select.
5. Xcode → **Product → Archive** → **Distribute App → App Store Connect → Upload**.
6. App Store Connect me bharo:
   - Privacy Policy URL: `https://<domain>/privacy`
   - **App Privacy** (nutrition label): Email, Name, User content (messages), Usage data; "Linked to user", tracking: No.
   - Screenshots (6.7" aur 6.5" iPhone), description, keywords, support URL, age rating 12+ ya 4+.
   - **Review notes me ek demo login (email + password) zaroor do**, Apple reviewer bina login ke app test nahi kar paayega.
7. Pehle **TestFlight** se khud test karo, phir **Submit for Review** (1 se 3 din).

⚠️ Apple review ke known points:
- **Account delete** app ke andar hona chahiye: ✅ ready hai (sidebar → account → Delete account).
- **Google login hai to Apple ka rule 4.8**: kabhi kabhi reviewer "Sign in with Apple" maangta hai. Hamare paas email/password login bhi hai, isliye usually chal jaata hai. Agar reject hua to "Sign in with Apple" add karna padega (bata dena, kar denge).
- Bahut simple "website wrapper" apps reject hote hain (4.2). Hamara app quiz, study plan, streak aur account features ke saath ek proper app hai, phir bhi screenshots me ye features dikhana.

---

## Part 6: Launch ke baad

- OpenRouter usage aur Supabase usage roz check karo (free tier limits).
- Jab customers aane lagein: Razorpay Pro plan (alag step), `STUDY_TOOLS_USE_CREDITS=true`, `FREE_RETRIES=false` se limits tight kar sakte ho.
- Privacy policy me kuch naya data collect karo to `/privacy` page update karna.
