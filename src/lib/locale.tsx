import {
  Children,
  cloneElement,
  createContext,
  isValidElement,
  useContext,
  useEffect,
  useState,
  type ReactNode,
  type ReactElement,
} from "react";
const translations: Record<string, string> = {
  "Careers": "職涯機會",
  "About Us": "關於我們",
  "Benefits": "福利",
  "FAQs": "常見問題",
  "Join Us": "加入我們",
  "Build Your Career": "開創您的職涯",
  "with": "加入",
  "Join our team — local and international talent are welcome!": "歡迎本地與國際人才加入我們的團隊！",
  "Competitive": "完善的",
  "Career": "職涯",
  "Growth": "成長",
  "A Global Work": "國際化的",
  "Environment": "工作環境",
  "Explore Opportunities": "探索工作機會",
  "Sign in to manage your career journey.": "登入以管理您的職涯旅程。",
  "or": "或",
  "Book Shift": "登記班次",
  "Selected": "已選取",
  "Ends next day": "翌日結束",
  "No bonus configured": "未設定獎金",
  "No shifts are published for this date. Try another date or warehouse.": "此日期尚未發布班次，請選擇其他日期或倉庫。",
  "Places left:": "剩餘名額：",
  "Closes": "截止日期",
  "/ hour": "／小時",
  "Ineligible": "尚未符合資格",
  "Administrator document approval is required.": "須先取得管理員的證件審核核准。",
  "Complete your identity details before booking.": "登記前請先完成身分資料。",
  "Upload both documents and their expiry dates.": "請上傳兩份證件並填寫到期日。",
  "Renew your expired documents before booking.": "請先更新過期證件再登記。",
  "Hot Jobs — Top 3 Highest Earning Shifts": "熱門班次 — 收入最高的三個班次",
  "No hot shifts available right now.": "目前沒有符合條件的熱門班次。",
  "Browse shifts": "瀏覽班次",
  "View / Book Shift": "查看／登記班次",
  "Potential 12h earnings": "十二小時預估收入",
  "12h bonus: +": "十二小時獎金：+",
  "🥇 #1 Hottest": "🥇 第一名 熱門班次",
  "🥈 #2 Trending": "🥈 第二名 推薦班次",
  "🥉 #3 Great Pay": "🥉 第三名 優質待遇",
  "Upload ARC": "上傳居留證",
  "Upload work permit": "上傳工作許可",
  "Upload ARC back (if needed)": "上傳居留證背面（如需要）",
  "Read uploaded document": "讀取已上傳證件",
  "Reading document…": "正在讀取證件…",
  "Reading your document securely…": "正在安全地讀取您的證件…",
  "Review document details": "核對證件資料",
  "View document": "查看證件",
  "View original document": "查看原始證件",
  "View ARC back": "查看居留證背面",
  "Open full size": "開啟完整大小",
  "English legal name": "英文法定姓名",
  "Nationality": "國籍",
  "ARC expiry date": "居留證到期日",
  "Permit / approval number": "許可文號",
  "Authorization end date": "工作許可迄日",
  "Printed name": "證件姓名",
  "Employer": "雇主",
  "Issue date": "核發日期",
  "Authorization start date": "工作許可起日",
  "Permit category": "許可類別",
  "Detected — check carefully": "已讀取，請仔細核對",
  "Conflicts with existing record": "與現有資料不符",
  "Needs review": "需要核對",
  "Not detected": "未讀取到",
  "I have checked these details against the uploaded document.": "我已核對以上資料與上傳的證件相符。",
  "Submit for review": "送交審核",
  "Submitted for administrator review": "已送交管理員審核",
  "Upload a clear document with all corners visible.": "請上傳清晰且四角完整的證件照片。",
  "Expiry date needs review.": "請核對到期日。",
  "APPROVED": "已核准",
  "ACTION REQUIRED": "需要補件",
  "SUBMITTED": "已送出",
  "PENDING REVIEW": "待審核",
  "JPG, PNG or PDF · up to 10 MB · Private document processing": "JPG、PNG 或 PDF · 最大 10 MB · 私密證件處理",
  "Check the name, document number and expiry date.": "請核對姓名、證件號碼及到期日。",
  "Confirm only information printed on your document. Missing values need manual review. Legal name and ARC changes require administrator approval.": "請僅確認證件上列印的資料。未讀取到的欄位需要人工核對。法定姓名及居留證號碼變更須由管理員核准。",
  Overview: "總覽",
  "Available shifts": "可排班次",
  "My shifts": "我的班次",
  Announcements: "公告",
  "My profile": "個人資料",
  "YOUR WORKDAY, SIMPLIFIED": "讓工作更簡單",
  "Your next opportunity starts here.": "下一個機會，從這裡開始。",
  "A good day starts": "美好的一天，",
  "with your next shift.": "從下一個班次開始。",
  "Explore warehouse opportunities, find your perfect schedule, and make every shift count.":
    "探索倉庫工作機會，找到適合的時間，讓每個班次都有收穫。",
  "Find a shift": "尋找班次",
  "Upcoming shifts": "即將到來的班次",
  "Your confirmed schedule": "已確認的排班",
  "Shifts worked": "已完成班次",
  "Every shift is a step forward": "每個班次都是向前的一步",
  "Verified streak": "連續出勤",
  "Consecutive shifts attended": "連續完成的班次",
  Cancellations: "取消次數",
  "Keep your attendance strong": "維持良好出勤紀錄",
  "Your documents": "您的證件",
  "Manage profile": "管理個人資料",
  "Find your next shift": "尋找下一個班次",
  "View all": "查看全部",
  "The noticeboard": "公告欄",
  Pinned: "置頂",
  "UPLOAD REQUIRED": "需要上傳",
  UPLOADED: "已上傳",
  "Expiry date": "到期日",
  "Add your document and expiry date": "上傳證件並填寫到期日",
  "Upload document": "上傳證件",
  "Replace document": "更換證件",
  View: "檢視",
  Scan: "辨識",
  "Extracted text": "辨識文字",
  "We’re here for you": "我們隨時為您提供協助",
  "Questions about your shifts or documents? Your dispatch team can help.":
    "對班次或證件有疑問？請聯絡您的派工團隊。",
  "Contact your team": "聯絡您的團隊",
  "View your recruiter details →": "查看招募人員資料 →",
  "FIND YOUR NEXT OPPORTUNITY": "尋找下一個機會",
  "Choose your day, find your warehouse, and make it count.":
    "選擇日期與倉庫，開始您的下一個班次。",
  TODAY: "今天",
  "Search warehouses": "搜尋倉庫",
  Directions: "路線導航",
  "Warehouse shift": "倉庫班次",
  "Attendance rewards": "出勤獎金",
  "per hour": "每小時",
  "Book this shift": "預約此班次",
  "Cancel booking": "取消預約",
  "Updating…": "更新中…",
  "Document approval required": "需要證件審核",
  "Booking closed": "預約已截止",
  "Complete your profile, upload valid documents, and get administrator approval to book shifts.":
    "請完成個人資料、上傳有效證件，並等待管理員審核後預約班次。",
  "No shifts on this date": "此日期沒有班次",
  "Try another date or warehouse. New schedules will appear here as soon as your team publishes them.":
    "請嘗試其他日期或倉庫。新班次發布後會立即顯示。",
  Previous: "上一頁",
  Next: "下一頁",
  "Your confirmed schedule and booking history.": "已確認的排班與預約紀錄。",
  "Your next shift is waiting": "下一個班次正等著您",
  "Find an available shift to start building your schedule.":
    "尋找可預約的班次，開始安排您的工作時間。",
  "STAY IN THE KNOW": "掌握最新消息",
  "Company news, shift updates, and a little extra motivation.":
    "公司消息、班次異動與獎勵資訊。",
  "All updates": "所有公告",
  "No announcements yet": "目前沒有公告",
  "Your details, documents, and account information.":
    "您的個人資料、證件與帳號資訊。",
  "ARC number": "居留證號碼",
  "Recruiter code": "招募代碼",
  Unassigned: "尚未指派",
  "Pending administrator entry": "等待管理員填寫",
  "Chinese name / 中文姓名": "中文姓名",
  Gender: "性別",
  "Date of birth": "出生日期",
  "Taiwan phone": "台灣電話",
  "City / 城市": "城市",
  "Emergency contact": "緊急聯絡人",
  "Emergency phone": "緊急聯絡電話",
  "Save changes": "儲存變更",
  "Saving…": "儲存中…",
  "Contact your administrator to correct your legal name or ARC number.":
    "如需更正法定姓名或居留證號碼，請聯絡管理員。",
  "Account security": "帳號安全",
  "Update your password or email address.": "更新密碼或電子郵件地址。",
  "New email (optional)": "新電子郵件（選填）",
  "New password (optional)": "新密碼（選填）",
  "Update account": "更新帳號",
  "Nothing here yet": "目前沒有資料",
  "New information will appear here when it is available.":
    "有新的資訊時會顯示在這裡。",
  "Loading your workspace…": "正在載入工作空間…",
  "We couldn’t load this information": "無法載入資訊",
  "Try again": "重試",
  "New shifts coming soon": "即將發布新班次",
  "You’re all caught up": "您已掌握最新資訊",
  Compliant: "審核通過",
  "Pending Review": "待審核",
  "Expiring Soon": "即將到期",
  Disqualified: "資格不符",
  Suspended: "已停權",
  Confirmed: "已確認",
  Cancelled: "已取消",
  Completed: "已完成",
  Open: "開放預約",
  Full: "已額滿",
  Important: "重要",
  Shift: "班次",
  Bonus: "獎金",
  Safety: "安全",
  "Sign in": "登入",
  "Welcome back.": "歡迎回來。",
  "Email address": "電子郵件地址",
  Password: "密碼",
  "Show password": "顯示密碼",
  "Hide password": "隱藏密碼",
  "Forgot password?": "忘記密碼？",
  "Create an account": "建立帳號",
  "New to Hive Capital?": "第一次使用 Hive Capital？",
  "Create account": "建立帳號",
  "Full legal name": "法定全名",
  "Recruiter code (optional)": "招募代碼（選填）",
  "Confirm password": "確認密碼",
  "Back to sign in": "返回登入",
  "Send reset link": "傳送重設連結",
  "Update password": "更新密碼",
  "Please wait…": "請稍候…",
  "YOUR WORKFORCE, CONNECTED": "連結您的工作機會",
  "Good work.": "努力工作，",
  "Great possibilities.": "無限可能。",
  "Find shifts that fit your schedule": "尋找適合時間的班次",
  "Know your rates and rewards upfront": "提前掌握時薪與獎金",
  "Keep your documents safe and organized": "安全保管並管理證件",
  "Explore the new experience": "探索全新體驗",
  "Worker preview": "工作人員預覽",
  "Admin preview": "管理員預覽",
  "Secure email authentication · Powered by Supabase":
    "安全電子郵件驗證 · 由 Supabase 提供",
  "Preview mode · Sample data only · Changes reset when you leave":
    "預覽模式 · 僅使用範例資料 · 離開後變更會重設",
  "Sign out": "登出",
  "YOUR WORKSPACE": "您的工作空間",
  "WORKFORCE PORTAL": "工作人員入口",
  "Worker workspace": "工作人員工作空間",
  Workspace: "工作空間",
  "Sample data preview": "範例資料預覽",
  "OPPORTUNITIES AHEAD": "機會就在前方",
  EXPLORE: "探索",
  Close: "關閉",
  "Open navigation": "開啟導覽",
  "Close navigation": "關閉導覽",
};
interface Locale {
  language: string;
  setLanguage: (value: string) => void;
}
const Context = createContext<Locale>({
  language: "en",
  setLanguage: () => {},
});
export function LocaleProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState(
    () => localStorage.getItem("portal-language") ?? "en",
  );
  useEffect(() => {
    localStorage.setItem("portal-language", language);
    document.documentElement.lang = language === "zh" ? "zh-Hant" : "en";
  }, [language]);
  return (
    <Context.Provider value={{ language, setLanguage }}>
      {children}
    </Context.Provider>
  );
}
export function useLocale() {
  return useContext(Context);
}
export function translate(text: string, language: string): string {
  if (language !== "zh") return text;
  const trimmed = text.trim(),
    prefix = text.slice(0, text.indexOf(trimmed)),
    suffix = text.slice(text.indexOf(trimmed) + trimmed.length);
  let result = translations[trimmed];
  if (!result) {
    result = trimmed
      .replace(/^Welcome back, (.+)$/, "歡迎回來，$1")
      .replace(
        /^Expires (\S+) · (\d+) days remaining$/,
        "到期日 $1 · 剩餘 $2 天",
      )
      .replace(/^Expired (\d+) days ago$/, "已過期 $1 天")
      .replace(/^(\d+) spots available$/, "剩餘 $1 個名額")
      .replace(/^(\d+) of (\d+) spots left$/, "剩餘 $1 / $2 個名額")
      .replace(/^Closes: /, "截止：")
      .replace(/^Warehouses · /, "倉庫 · ")
      .replace(/^(\d+) shifts$/, "$1 個班次");
  }
  return prefix + result + suffix;
}
// Translate rendered UI text and presentation props only; values, identifiers, URLs,
// event handlers, business enums, and database payloads are never transformed.
export function Localized({ children }: { children: ReactNode }) {
  const { language } = useLocale();
  function visit(nodes: ReactNode): ReactNode {
    const mapped = Children.map(nodes, (node) => {
      if (typeof node === "string") return translate(node, language);
      if (!isValidElement(node)) return node;
      const el = node as ReactElement<Record<string, unknown>>;
      if (el.props["data-no-translate"]) return el;
      const props: Record<string, unknown> = {};
      if (
        el.type === "option" &&
        el.props.value === undefined &&
        typeof el.props.children === "string"
      )
        props.value = el.props.children;
      for (const key of [
        "title",
        "description",
        "eyebrow",
        "label",
        "note",
        "placeholder",
        "submitLabel",
        "aria-label",
      ])
        if (typeof el.props[key] === "string")
          props[key] = translate(el.props[key] as string, language);
      if (el.props.children !== undefined)
        props.children = visit(el.props.children as ReactNode);
      return cloneElement(el, props);
    });
    return Array.isArray(nodes) ? mapped : (mapped?.[0] ?? null);
  }
  return <>{visit(children)}</>;
}
