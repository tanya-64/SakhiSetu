export type LangCode = 'en-IN' | 'ta-IN' | 'kn-IN' | 'hi-IN';

export interface AppStrings {
  brandName: string;
  groupName: string;
  // Top bar & nav
  openVoiceHelper: string;
  openGroupPortal: string;
  openVoiceChat: string;
  backToHome: string;
  signOut: string;
  adminConsole: string;
  liveDashboard: string;
  openLiveDashboard: string;
  liveSynced: string;
  // Intro page
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  card1Title: string;
  card1Desc: string;
  card2Title: string;
  card2Desc: string;
  card3Title: string;
  card3Desc: string;
  card4Title: string;
  card4Desc: string;
  // Login page
  loginTitle: string;
  loginSubtitle: string;
  quickFillRole: string;
  roleAdmin: string;
  roleLeader: string;
  roleMember: string;
  emailLabel: string;
  passwordLabel: string;
  continueBtn: string;
  signingIn: string;
  // Admin page
  adminTitle: string;
  signedInAs: string;
  groupRulesTitle: string;
  groupRulesSubtitle: string;
  resetDemoData: string;
  ruleWorkSharedTitle: string;
  ruleWorkSharedValue: string;
  ruleFreshStartTitle: string;
  ruleFreshStartValue: string;
  ruleMinWageTitle: string;
  ruleMinWageValue: string;
  ruleGroupSavingsTitle: string;
  ruleGroupSavingsValue: string;
  ourGroupMembers: string;
  colMember: string;
  colRole: string;
  colSkills: string;
  colPhonePrivacy: string;
  colAvailability: string;
  sharedFamilyPhone: string;
  personalPhone: string;
  available: string;
  unavailableUntouched: string;
  groupActivityLog: string;
  // Dashboard & Workspace
  dashboardTitle: string;
  workReliability: string;
  cutting: string;
  stitching: string;
  finishing: string;
  workspaceTitle: string;
  activeOrder: string;
  sec1Title: string;
  underpriced: string;
  safePrice: string;
  labourPerPiece: string;
  buyerOffer: string;
  safeMinPrice: string;
  quote15: string;
  materials: string;
  expensesSavings: string;
  totalWagePool: string;
  sec2Title: string;
  sec2Subtitle: string;
  guaranteedMinPrefix: string;
  piecesUnit: string;
  floorProtected: string;
  reliabilityLabel: string;
  groupApprovalPrompt: string;
  saveGroupApproval: string;
  sec3Title: string;
  calculatePay: string;
  exportLokos: string;
  noDeliveriesYet: string;
  statusSubmitted: string;
  statusNeedsSecondCheck: string;
  statusPaidConfirmed: string;
  statusVerified: string;
  verifyBtn: string;
  secondCheckBtn: string;
  questionsTitle: string;
  questionsSafeNote: string;
  // WhatsApp Voice Helper
  waHelperTitle: string;
  waHelperSubtitle: string;
  waTab1: string;
  waTab1Desc: string;
  waTab2: string;
  waTab2Desc: string;
  waTab3: string;
  waTab3Desc: string;
  waTab4: string;
  waTab4Desc: string;
  waOnline: string;
  waE2E: string;
  waPlaceholder: string;
  waListening: string;
  waStopSend: string;
  waPlayLabel: string;
  waPlaying: string;
  // Streamlined 4-Step Dashboard Flow
  step1Title: string;
  step1Sub: string;
  step2Title: string;
  step2Sub: string;
  step3Title: string;
  step3Sub: string;
  step4Title: string;
  step4Sub: string;
  activeStepBadge: string;
  fairPriceApprovedBadge: string;
  colTrackRecord: string;
  colAssignedPieces: string;
  colStatus: string;
  nobodyLeftOutNote: string;
  qualityCheckCol: string;
  payoutConfirmCol: string;
  rotatingCheckerLabel: string;
  checkedLabel: string;
  waitingSecondSister: string;
  waitingVoicePin: string;
  provisionalLabel: string;
  confirmedCheck: string;
  disputesCountLabel: string;
}

const EN: AppStrings = {
  brandName: 'SakhiSetu',
  groupName: 'Kaveri Pengal SHG',
  openVoiceHelper: 'WhatsApp Voice Helper',
  openGroupPortal: 'Open Group Portal',
  openVoiceChat: 'Open Voice Chat',
  backToHome: 'Back to Home',
  signOut: 'Sign Out',
  adminConsole: 'Group Settings',
  liveDashboard: 'Group Dashboard',
  openLiveDashboard: 'Open Group Dashboard',
  liveSynced: 'Live Synced',
  heroBadge: "Voice Helper for Women's Self-Help Groups",
  heroTitle: 'Fair work and honest pay, in your own voice.',
  heroSubtitle:
    "A simple voice helper for Women's Self-Help Groups to check order prices, share work fairly, and confirm every rupee earned.",
  card1Title: 'Fair Price Check',
  card1Desc:
    'Checks cloth, expenses, and wages before accepting any order so the group never works at a loss.',
  card2Title: 'Fair Work for Every Sister',
  card2Desc:
    'Half the order is shared equally among all available members, and half goes to steady, on-time workers.',
  card3Title: 'Your Pay, Your Secret PIN',
  card3Desc:
    'Even on a shared family phone, only you can hear your earnings using your 4-digit voice PIN.',
  card4Title: 'Safe to Speak Up',
  card4Desc:
    'If a piece count or payment looks wrong, you can ask for a check without ever losing future work.',
  loginTitle: 'Welcome to SakhiSetu',
  loginSubtitle: 'Sign in to view your group orders, work share, and pay',
  quickFillRole: 'Choose who is signing in:',
  roleAdmin: 'Federation Helper',
  roleLeader: 'Leader: Sunita Devi',
  roleMember: 'Member: Meena',
  emailLabel: 'Email',
  passwordLabel: 'Password',
  continueBtn: 'Continue',
  signingIn: 'Signing in...',
  adminTitle: 'Group Settings & Members',
  signedInAs: 'Signed in as',
  groupRulesTitle: 'Our Group Rules',
  groupRulesSubtitle: 'Set together by Kaveri Pengal SHG sisters.',
  resetDemoData: 'Reset Demo Data',
  ruleWorkSharedTitle: 'How Work is Shared',
  ruleWorkSharedValue: 'Half equal for all, half by track record',
  ruleFreshStartTitle: 'Fresh Start Rule',
  ruleFreshStartValue: 'New members start at 60%; 3 good orders restore any dip',
  ruleMinWageTitle: 'Minimum Daily Wage Floor',
  ruleMinWageValue: '₹60 / piece',
  ruleGroupSavingsTitle: 'Group Savings',
  ruleGroupSavingsValue: '5% of order value',
  ourGroupMembers: 'Our Group Members (12 Sisters)',
  colMember: 'Sister',
  colRole: 'Role',
  colSkills: 'Skills',
  colPhonePrivacy: 'Phone Privacy',
  colAvailability: 'Availability',
  sharedFamilyPhone: 'Shared Family Phone (PIN Protected)',
  personalPhone: 'Personal Phone',
  available: 'Available',
  unavailableUntouched: 'On Leave (Work record safe)',
  groupActivityLog: 'Recent Group Activity',
  dashboardTitle: 'Group Dashboard',
  workReliability: 'Work Reliability',
  cutting: 'Cutting',
  stitching: 'Stitching',
  finishing: 'Finishing',
  workspaceTitle: 'Active Order Workspace',
  activeOrder: 'Active Order',
  sec1Title: '1. Order Cost & Price Check',
  underpriced: 'Price Too Low',
  safePrice: 'Fair Price',
  labourPerPiece: 'Wages / piece',
  buyerOffer: 'Buyer Offer',
  safeMinPrice: 'Safe Minimum',
  quote15: 'Suggested Quote',
  materials: 'Cloth & Materials',
  expensesSavings: 'Expenses & Group Savings',
  totalWagePool: 'Total Wages for Sisters',
  sec2Title: '2. Fair Work Split (12 Sisters)',
  sec2Subtitle: 'Half shared equally, half by steady work record.',
  guaranteedMinPrefix: 'Every available sister is guaranteed at least',
  piecesUnit: 'pieces',
  floorProtected: 'Minimum Protected',
  reliabilityLabel: 'Reliability',
  groupApprovalPrompt: 'Enter group approval reason...',
  saveGroupApproval: 'Save with Group Approval',
  sec3Title: '3. Quality Check, Pay & Questions',
  calculatePay: 'Calculate Pay',
  exportLokos: 'Export to LokOS',
  noDeliveriesYet: 'No finished work submitted for this order yet.',
  statusSubmitted: 'Submitted',
  statusNeedsSecondCheck: 'Needs 2nd Member Check',
  statusPaidConfirmed: 'Paid & Confirmed ("Haan")',
  statusVerified: 'Verified',
  verifyBtn: 'Verify Good (A)',
  secondCheckBtn: '2nd Check → B',
  questionsTitle: 'Questions & Checks',
  questionsSafeNote: 'Asking a question never reduces your future work.',
  waHelperTitle: 'WhatsApp Voice Helper',
  waHelperSubtitle: 'Speak or type your own message — the Group Dashboard updates live.',
  waTab1: '1. New Order',
  waTab1Desc: 'Leader sends an order by voice or text (item, count, days/weeks, buyer price).',
  waTab2: '2. Finished Work',
  waTab2Desc: 'Member shares how many pieces she finished for the active order.',
  waTab3: '3. My Pay',
  waTab3Desc: 'Member checks her pay privately with her 4-digit Voice PIN and confirms.',
  waTab4: '4. Ask a Question',
  waTab4Desc: 'Member asks to re-check a count or grade safely without losing future work.',
  waOnline: 'online',
  waE2E: 'Messages are private. Only you and your group records can see your pay.',
  waPlaceholder: 'Speak or type a message...',
  waListening: 'Listening',
  waStopSend: 'Stop & Send',
  waPlayLabel: 'Play Read-Back',
  waPlaying: 'Playing...',
  step1Title: '1. Order & Fair Price Check',
  step1Sub: 'Checks materials and fair wages.',
  step2Title: '2. Fair Work Sharing',
  step2Sub: 'Every sister gets a guaranteed minimum share.',
  step3Title: '3. Quality & Counting',
  step3Sub: 'Verified by rotating checker Priya.',
  step4Title: '4. Confirm & Payout',
  step4Sub: 'Secret Voice PIN + voice confirmation ("Haan").',
  activeStepBadge: 'Active',
  fairPriceApprovedBadge: '✓ Fair Price Approved',
  colTrackRecord: 'Work Track Record',
  colAssignedPieces: 'Assigned Pieces',
  colStatus: 'Status',
  nobodyLeftOutNote: 'Nobody is left out.',
  qualityCheckCol: 'Quality Check',
  payoutConfirmCol: 'Payout & Confirmation',
  rotatingCheckerLabel: 'Rotating Checker',
  checkedLabel: 'Checked',
  waitingSecondSister: 'Waiting for 2nd sister check',
  waitingVoicePin: 'Waiting for Voice PIN',
  provisionalLabel: 'Provisional',
  confirmedCheck: 'Confirmed ✓',
  disputesCountLabel: 'Disputes',
};

const TA: AppStrings = {
  brandName: 'சகிசேது (SakhiSetu)',
  groupName: 'காவேரி பெண்கள் சுயஉதவிக் குழு',
  openVoiceHelper: 'வாட்ஸ்அப் குரல் உதவி',
  openGroupPortal: 'குழு பக்கத்தைத் திற',
  openVoiceChat: 'குரல் உரையாடல் திற',
  backToHome: 'முகப்புக்குத் திரும்பு',
  signOut: 'வெளியேறு',
  adminConsole: 'குழு அமைப்புகள்',
  liveDashboard: 'குழுப் பலகை',
  openLiveDashboard: 'குழுப் பலகையைத் திற',
  liveSynced: 'நேரடி இணைப்பு',
  heroBadge: 'மகளிர் சுயஉதவிக் குழுக்களுக்கான குரல் உதவி',
  heroTitle: 'உங்கள் குரலிலேயே நியாயமான வேலையும் நேர்மையான கூலியும்.',
  heroSubtitle:
    'ஆர்டர் விலையைச் சரிபார்க்க, வேலையை நியாயமாகப் பகிர, மற்றும் ஒவ்வொரு ரூபாயையும் உறுதிப்படுத்த மகளிர் சுயஉதவிக் குழுக்களுக்கான எளிய குரல் உதவி.',
  card1Title: 'நியாய விலை சரிபார்ப்பு',
  card1Desc:
    'நஷ்டம் வராமல் இருக்க, துணி, செலவு மற்றும் கூலியை ஆர்டர் எடுக்கும் முன்பே சரிபார்க்கிறது.',
  card2Title: 'ஒவ்வொரு சகோதரிக்கும் நியாயப் பங்கு',
  card2Desc:
    'வேலையின் பாதி அனைவருக்கும் சமமாகவும், மீதி பாதி நேரத்திற்கு முடிப்பவர்களுக்கும் பகிரப்படுகிறது.',
  card3Title: 'உங்கள் சம்பளம், உங்கள் ரகசிய PIN',
  card3Desc:
    'குடும்பத்தில் ஒரே போன் இருந்தாலும், 4 இலக்க குரல் PIN மூலம் நீங்கள் மட்டுமே உங்கள் சம்பளத்தைக் கேட்க முடியும்.',
  card4Title: 'தைரியமாகக் கேள்வி கேட்கலாம்',
  card4Desc:
    'எண்ணிக்கை அல்லது கூலியில் சந்தேகம் இருந்தால் கேட்கலாம்; இதனால் எதிர்கால வேலை ஒருபோதும் குறையாது.',
  loginTitle: 'சகிசேதுவிற்கு நல்வரவு',
  loginSubtitle: 'குழு ஆர்டர்கள், வேலைப் பங்கு மற்றும் சம்பளத்தைப் பார்க்க உள்நுழையவும்',
  quickFillRole: 'யார் உள்நுழைகிறார்கள் என்பதைத் தேர்ந்தெடுக்கவும்:',
  roleAdmin: 'கூட்டமைப்பு உதவியாளர்',
  roleLeader: 'தலைவி: சுனிதா தேவி',
  roleMember: 'உறுப்பினர்: மீனா',
  emailLabel: 'மின்னஞ்சல்',
  passwordLabel: 'கடவுச்சொல்',
  continueBtn: 'தொடரவும்',
  signingIn: 'உள்நுழைகிறது...',
  adminTitle: 'குழு அமைப்புகள் & உறுப்பினர்கள்',
  signedInAs: 'உள்நுழைந்தவர்:',
  groupRulesTitle: 'நமது குழு விதிகள்',
  groupRulesSubtitle: 'காவேரி பெண்கள் குழு சகோதரிகள் இணைந்து அமைத்தவை.',
  resetDemoData: 'டெமோவை மீட்டமை',
  ruleWorkSharedTitle: 'வேலை பகிரும் முறை',
  ruleWorkSharedValue: 'பாதி அனைவருக்கும் சமம், பாதி செயல்பாட்டின் அடிப்படையில்',
  ruleFreshStartTitle: 'புதிய தொடக்க விதி',
  ruleFreshStartValue: 'புதியவர்கள் 60% இல் தொடங்குவர்; 3 நல்ல ஆர்டர்கள் மதிப்பை உயர்த்தும்',
  ruleMinWageTitle: 'குறைந்தபட்ச கூலி வரம்பு',
  ruleMinWageValue: '₹60 / துணி',
  ruleGroupSavingsTitle: 'குழு சேமிப்பு',
  ruleGroupSavingsValue: 'ஆர்டர் மதிப்பில் 5%',
  ourGroupMembers: 'நமது குழு உறுப்பினர்கள் (12 சகோதரிகள்)',
  colMember: 'சகோதரி',
  colRole: 'பொறுப்பு',
  colSkills: 'திறன்கள்',
  colPhonePrivacy: 'போன் பாதுகாப்பு',
  colAvailability: 'வருகை நிலை',
  sharedFamilyPhone: 'குடும்பப் பொது போன் (PIN பாதுகாப்பு)',
  personalPhone: 'தனிப்பட்ட போன்',
  available: 'வேலைக்குத் தயார்',
  unavailableUntouched: 'விடுப்பு (வேலைப் பதிவு பாதுகாப்பானது)',
  groupActivityLog: 'சமீபத்திய குழு நிகழ்வுகள்',
  dashboardTitle: 'குழுப் பலகை',
  workReliability: 'வேலை நம்பகத்தன்மை',
  cutting: 'வெட்டுதல்',
  stitching: 'தைத்தல்',
  finishing: 'முடித்தல்',
  workspaceTitle: 'செயலில் உள்ள ஆர்டர்',
  activeOrder: 'ஆர்டர்',
  sec1Title: '1. ஆர்டர் செலவு & விலை சரிபார்ப்பு',
  underpriced: 'விலை குறைவு',
  safePrice: 'நியாய விலை',
  labourPerPiece: 'கூலி / துணி',
  buyerOffer: 'வாங்குபவர் விலை',
  safeMinPrice: 'பாதுகாப்பான குறைந்தபட்சம்',
  quote15: 'பரிந்துரைக்கப்பட்ட விலை',
  materials: 'துணி & பொருட்கள்',
  expensesSavings: 'செலவு & குழு சேமிப்பு',
  totalWagePool: 'சகோதரிகளுக்கான மொத்த கூலி',
  sec2Title: '2. நியாய வேலைப் பங்கீடு (12 சகோதரிகள்)',
  sec2Subtitle: 'பாதி சமமாகவும், பாதி நம்பகத்தன்மையின் அடிப்படையிலும்.',
  guaranteedMinPrefix: 'ஒவ்வொரு சகோதரிக்கும் குறைந்தது',
  piecesUnit: 'துணிகள்',
  floorProtected: 'குறைந்தபட்சம் பாதுகாக்கப்பட்டது',
  reliabilityLabel: 'நம்பகத்தன்மை',
  groupApprovalPrompt: 'குழு ஒப்புதல் காரணத்தை எழுதவும்...',
  saveGroupApproval: 'குழு ஒப்புதலுடன் சேமி',
  sec3Title: '3. தரச் சரிபார்ப்பு, கூலி & கேள்விகள்',
  calculatePay: 'கூலி கணக்கிடு',
  exportLokos: 'LokOS-க்கு ஏற்றுமதி செய்',
  noDeliveriesYet: 'இந்த ஆர்டருக்கு இன்னும் முடித்த துணிகள் பதிவாகவில்லை.',
  statusSubmitted: 'சமர்ப்பிக்கப்பட்டது',
  statusNeedsSecondCheck: '2-வது உறுப்பினர் சரிபார்ப்பு தேவை',
  statusPaidConfirmed: 'சம்பளம் உறுதி ("ஆமாம்")',
  statusVerified: 'சரிபார்க்கப்பட்டது',
  verifyBtn: 'தரம் சரி (A)',
  secondCheckBtn: '2-வது சரிபார்ப்பு → B',
  questionsTitle: 'கேள்விகள் & சரிபார்ப்புகள்',
  questionsSafeNote: 'கேள்வி கேட்பதால் உங்கள் எதிர்கால வேலை ஒருபோதும் குறையாது.',
  waHelperTitle: 'வாட்ஸ்அப் குரல் உதவி',
  waHelperSubtitle: 'உங்கள் செய்தியைப் பேசுங்கள் அல்லது தட்டச்சு செய்யுங்கள் — குழுப் பலகை உடனே மாறும்.',
  waTab1: '1. புதிய ஆர்டர்',
  waTab1Desc: 'தலைவி ஆர்டர் விவரத்தை குரல் அல்லது உரையாக அனுப்புகிறார்.',
  waTab2: '2. முடித்த வேலை',
  waTab2Desc: 'உறுப்பினர் முடித்த துணிகளின் எண்ணிக்கையைத் தெரிவிக்கிறார்.',
  waTab3: '3. என் சம்பளம்',
  waTab3Desc: '4 இலக்க குரல் PIN மூலம் சம்பளத்தைக் கேட்டு உறுதிப்படுத்துகிறார்.',
  waTab4: '4. கேள்வி கேட்க',
  waTab4Desc: 'எதிர்கால வேலை குறையாமல் எண்ணிக்கை அல்லது தரத்தைச் சரிபார்க்கக் கேட்கிறார்.',
  waOnline: 'இணைப்பில் உள்ளது',
  waE2E: 'உங்கள் தகவல்கள் பாதுகாப்பானவை. உங்கள் சம்பளத்தை நீங்கள் மட்டுமே பார்க்க முடியும்.',
  waPlaceholder: 'பேசவும் அல்லது தட்டச்சு செய்யவும்...',
  waListening: 'கேட்கிறது',
  waStopSend: 'நிறுத்தி அனுப்பு',
  waPlayLabel: 'தமிழில் கேட்க',
  waPlaying: 'ஒலிக்கிறது...',
  step1Title: '1. ஆர்டர் & நியாய விலை',
  step1Sub: 'பொருட்கள் மற்றும் நியாயக் கூலியைச் சரிபார்க்கிறது.',
  step2Title: '2. நியாய வேலைப் பகிர்வு',
  step2Sub: 'ஒவ்வொரு சகோதரிக்கும் குறைந்தபட்சப் பங்கு உறுதி.',
  step3Title: '3. தரம் & எண்ணிக்கை',
  step3Sub: 'சுழற்சி சரிபார்ப்பாளர் பிரியா சரிபார்க்கிறார்.',
  step4Title: '4. உறுதி & கூலி பட்டுவாடா',
  step4Sub: 'ரகசிய குரல் PIN + குரல் சம்மதம் ("ஆமாம்").',
  activeStepBadge: 'செயலில்',
  fairPriceApprovedBadge: '✓ நியாய விலை ஏற்கப்பட்டது',
  colTrackRecord: 'வேலைப் பதிவு',
  colAssignedPieces: 'ஒதுக்கிய துணிகள்',
  colStatus: 'நிலை',
  nobodyLeftOutNote: 'யாருக்கும் வாய்ப்பு மறுக்கப்படாது.',
  qualityCheckCol: 'தரச் சரிபார்ப்பு',
  payoutConfirmCol: 'கூலி & உறுதிப்படுத்தல்',
  rotatingCheckerLabel: 'சுழற்சி சரிபார்ப்பாளர்',
  checkedLabel: 'சரிபார்க்கப்பட்டது',
  waitingSecondSister: '2-வது சகோதரி சரிபார்ப்புக்குக் காத்திருக்கிறது',
  waitingVoicePin: 'குரல் PIN-க்காகக் காத்திருக்கிறது',
  provisionalLabel: 'தற்காலிகம்',
  confirmedCheck: 'உறுதி ✓',
  disputesCountLabel: 'கேள்விகள்',
};

const KN: AppStrings = {
  brandName: 'ಸಖಿಸೇತು (SakhiSetu)',
  groupName: 'ಕಾವೇರಿ ಪೆಂಗಳ್ ಸ್ವಸಹಾಯ ಸಂಘ',
  openVoiceHelper: 'ವಾಟ್ಸಾಪ್ ಧ್ವನಿ ಸಹಾಯಕ',
  openGroupPortal: 'ಗುಂಪಿನ ಪುಟ ತೆರೆಯಿರಿ',
  openVoiceChat: 'ಧ್ವನಿ ಚಾಟ್ ತೆರೆಯಿರಿ',
  backToHome: 'ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ',
  signOut: 'ಹೊರಬನ್ನಿ',
  adminConsole: 'ಗುಂಪಿನ ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
  liveDashboard: 'ಗುಂಪಿನ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
  openLiveDashboard: 'ಗುಂಪಿನ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯಿರಿ',
  liveSynced: 'ನೇರ ಸಂಪರ್ಕ',
  heroBadge: 'ಮಹಿಳಾ ಸ್ವಸಹಾಯ ಸಂಘಗಳಿಗಾಗಿ ಧ್ವನಿ ಸಹಾಯಕ',
  heroTitle: 'ನಿಮ್ಮದೇ ಧ್ವನಿಯಲ್ಲಿ ನ್ಯಾಯಯುತ ಕೆಲಸ ಮತ್ತು ಪ್ರಾಮಾಣಿಕ ಕೂಲಿ.',
  heroSubtitle:
    'ಮಹಿಳಾ ಸ್ವಸಹಾಯ ಸಂಘಗಳು ಆರ್ಡರ್ ಬೆಲೆ ಪರಿಶೀಲಿಸಲು, ಕೆಲಸವನ್ನು ಸಮಾನವಾಗಿ ಹಂಚಲು ಮತ್ತು ಪ್ರತಿಯೊಂದು ರೂಪಾಯಿಯನ್ನು ದೃಢಪಡಿಸಲು ಸರಳ ಧ್ವನಿ ಸಹಾಯಕ.',
  card1Title: 'ನ್ಯಾಯಯುತ ಬೆಲೆ ಪರಿಶೀಲನೆ',
  card1Desc:
    'ಗುಂಪಿಗೆ ನಷ್ಟವಾಗದಂತೆ ಆರ್ಡರ್ ಪಡೆಯುವ ಮುನ್ನವೇ ಬಟ್ಟೆ, ಖರ್ಚು ಮತ್ತು ಕೂಲಿಯನ್ನು ಪರಿಶೀಲಿಸುತ್ತದೆ.',
  card2Title: 'ಪ್ರತಿ ಸಹೋದರಿಗೆ ನ್ಯಾಯಯುತ ಕೆಲಸ',
  card2Desc:
    'ಅರ್ಧ ಕೆಲಸವನ್ನು ಎಲ್ಲರಿಗೂ ಸಮಾನವಾಗಿ ಹಂಚಲಾಗುತ್ತದೆ, ಉಳಿದ ಅರ್ಧ ನಿಯಮಿತವಾಗಿ ಕೆಲಸ ಮಾಡುವವರಿಗೆ ಸಿಗುತ್ತದೆ.',
  card3Title: 'ನಿಮ್ಮ ಸಂಬಳ, ನಿಮ್ಮ ರಹಸ್ಯ PIN',
  card3Desc:
    'ಕುಟುಂಬದಲ್ಲಿ ಒಂದೇ ಫೋನ್ ಇದ್ದರೂ, ನಿಮ್ಮ 4-ಅಂಕಿಯ ಧ್ವನಿ PIN ಮೂಲಕ ನೀವು ಮಾತ್ರ ನಿಮ್ಮ ಗಳಿಕೆಯನ್ನು ಕೇಳಬಹುದು.',
  card4Title: 'ಧೈರ್ಯವಾಗಿ ಪ್ರಶ್ನಿಸಬಹುದು',
  card4Desc:
    'ಲೆಕ್ಕ ಅಥವಾ ಸಂಬಳದಲ್ಲಿ ಅನುಮಾನವಿದ್ದರೆ ಕೇಳಬಹುದು; ಇದರಿಂದ ಭವಿಷ್ಯದ ಕೆಲಸ ಎಂದಿಗೂ ಕಡಿಮೆಯಾಗುವುದಿಲ್ಲ.',
  loginTitle: 'ಸಖಿಸೇತುಗೆ ಸ್ವಾಗತ',
  loginSubtitle: 'ಗುಂಪಿನ ಆರ್ಡರ್‌ಗಳು, ಕೆಲಸದ ಪಾಲು ಮತ್ತು ಸಂಬಳವನ್ನು ನೋಡಲು ಲಾಗಿನ್ ಆಗಿ',
  quickFillRole: 'ಯಾರು ಲಾಗಿನ್ ಆಗುತ್ತಿದ್ದಾರೆ ಎಂದು ಆರಿಸಿ:',
  roleAdmin: 'ಒಕ್ಕೂಟದ ಸಹಾಯಕರು',
  roleLeader: 'ನಾಯಕಿ: ಸುನೀತಾ ದೇವಿ',
  roleMember: 'ಸದಸ್ಯೆ: ಮೀನಾ',
  emailLabel: 'ಇಮೇಲ್',
  passwordLabel: 'ಪಾಸ್‌ವರ್ಡ್',
  continueBtn: 'ಮುಂದುವರಿಸಿ',
  signingIn: 'ಲಾಗಿನ್ ಆಗುತ್ತಿದೆ...',
  adminTitle: 'ಗುಂಪಿನ ಸೆಟ್ಟಿಂಗ್‌ಗಳು ಮತ್ತು ಸದಸ್ಯರು',
  signedInAs: 'ಲಾಗಿನ್ ಆದವರು:',
  groupRulesTitle: 'ನಮ್ಮ ಗುಂಪಿನ ನಿಯಮಗಳು',
  groupRulesSubtitle: 'ಕಾವೇರಿ ಪೆಂಗಳ್ ಗುಂಪಿನ ಸಹೋದರಿಯರು ಒಟ್ಟಾಗಿ ನಿರ್ಧರಿಸಿದ ನಿಯಮಗಳು.',
  resetDemoData: 'ಡೆಮೊ ಮರುಹೊಂದಿಸಿ',
  ruleWorkSharedTitle: 'ಕೆಲಸ ಹಂಚುವ ವಿಧಾನ',
  ruleWorkSharedValue: 'ಅರ್ಧ ಎಲ್ಲರಿಗೂ ಸಮಾನ, ಅರ್ಧ ಹಿಂದಿನ ಕೆಲಸದ ಆಧಾರದ ಮೇಲೆ',
  ruleFreshStartTitle: 'ಹೊಸ ಆರಂಭದ ನಿಯಮ',
  ruleFreshStartValue: 'ಹೊಸಬರು 60% ರಿಂದ ಆರಂಭ; 3 ಉತ್ತಮ ಆರ್ಡರ್‌ಗಳು ಅಂಕವನ್ನು ಮರುಸ್ಥಾಪಿಸುತ್ತವೆ',
  ruleMinWageTitle: 'ಕನಿಷ್ಠ ಕೂಲಿ ಮಿತಿ',
  ruleMinWageValue: '₹60 / ತುಂಡು',
  ruleGroupSavingsTitle: 'ಗುಂಪಿನ ಉಳಿತಾಯ',
  ruleGroupSavingsValue: 'ಆರ್ಡರ್ ಮೌಲ್ಯದ 5%',
  ourGroupMembers: 'ನಮ್ಮ ಗುಂಪಿನ ಸದಸ್ಯರು (12 ಸಹೋದರಿಯರು)',
  colMember: 'ಸಹೋದರಿ',
  colRole: 'ಪಾತ್ರ',
  colSkills: 'ಕೌಶಲ್ಯಗಳು',
  colPhonePrivacy: 'ಫೋನ್ ಗೌಪ್ಯತೆ',
  colAvailability: 'ಲಭ್ಯತೆ',
  sharedFamilyPhone: 'ಕುಟುಂಬದ ಹಂಚಿದ ಫೋನ್ (PIN ರಕ್ಷಿತ)',
  personalPhone: 'ವೈಯಕ್ತಿಕ ಫೋನ್',
  available: 'ಕೆಲಸಕ್ಕೆ ಸಿದ್ಧ',
  unavailableUntouched: 'ರಜೆ (ಕೆಲಸದ ದಾಖಲೆ ಸುರಕ್ಷಿತ)',
  groupActivityLog: 'ಇತ್ತೀಚಿನ ಗುಂಪಿನ ಚಟುವಟಿಕೆ',
  dashboardTitle: 'ಗುಂಪಿನ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
  workReliability: 'ಕೆಲಸದ ವಿಶ್ವಾಸಾರ್ಹತೆ',
  cutting: 'ಕತ್ತರಿಸುವುದು',
  stitching: 'ಹೊಲಿಗೆ',
  finishing: 'ಪೂರ್ಣಗೊಳಿಸುವಿಕೆ',
  workspaceTitle: 'ಪ್ರಸ್ತುತ ಆರ್ಡರ್',
  activeOrder: 'ಆರ್ಡರ್',
  sec1Title: '1. ಆರ್ಡರ್ ವೆಚ್ಚ ಮತ್ತು ಬೆಲೆ ಪರಿಶೀಲನೆ',
  underpriced: 'ಬೆಲೆ ಕಡಿಮೆ ಇದೆ',
  safePrice: 'ನ್ಯಾಯಯುತ ಬೆಲೆ',
  labourPerPiece: 'ಕೂಲಿ / ತುಂಡು',
  buyerOffer: 'ಖರೀದಿದಾರರ ಬೆಲೆ',
  safeMinPrice: 'ಸುರಕ್ಷಿತ ಕನಿಷ್ಠ ಬೆಲೆ',
  quote15: 'ಸೂಚಿಸಲಾದ ಬೆಲೆ',
  materials: 'ಬಟ್ಟೆ ಮತ್ತು ಸಾಮಗ್ರಿ',
  expensesSavings: 'ಖರ್ಚು ಮತ್ತು ಗುಂಪಿನ ಉಳಿತಾಯ',
  totalWagePool: 'ಸಹೋದರಿಯರ ಒಟ್ಟು ಕೂಲಿ',
  sec2Title: '2. ನ್ಯಾಯಯುತ ಕೆಲಸದ ಹಂಚಿಕೆ (12 ಸಹೋದರಿಯರು)',
  sec2Subtitle: 'ಅರ್ಧ ಸಮಾನವಾಗಿ, ಅರ್ಧ ವಿಶ್ವಾಸಾರ್ಹತೆಯ ಆಧಾರದ ಮೇಲೆ.',
  guaranteedMinPrefix: 'ಪ್ರತಿ ಸಹೋದರಿಗೆ ಕನಿಷ್ಠ',
  piecesUnit: 'ತುಂಡುಗಳು',
  floorProtected: 'ಕನಿಷ್ಠ ಪಾಲು ರಕ್ಷಿತ',
  reliabilityLabel: 'ವಿಶ್ವಾಸಾರ್ಹತೆ',
  groupApprovalPrompt: 'ಗುಂಪಿನ ಒಪ್ಪಿಗೆಯ ಕಾರಣವನ್ನು ಬರೆಯಿರಿ...',
  saveGroupApproval: 'ಗುಂಪಿನ ಒಪ್ಪಿಗೆಯೊಂದಿಗೆ ಉಳಿಸಿ',
  sec3Title: '3. ಗುಣಮಟ್ಟ, ಸಂಬಳ ಮತ್ತು ಪ್ರಶ್ನೆಗಳು',
  calculatePay: 'ಸಂಬಳ ಲೆಕ್ಕಹಾಕಿ',
  exportLokos: 'LokOS ಗೆ ರಫ್ತು ಮಾಡಿ',
  noDeliveriesYet: 'ಈ ಆರ್ಡರ್‌ಗೆ ಇನ್ನೂ ಪೂರ್ಣಗೊಂಡ ಕೆಲಸ ದಾಖಲಾಗಿಲ್ಲ.',
  statusSubmitted: 'ಸಲ್ಲಿಸಲಾಗಿದೆ',
  statusNeedsSecondCheck: '2ನೇ ಸದಸ್ಯರ ಪರಿಶೀಲನೆ ಅಗತ್ಯ',
  statusPaidConfirmed: 'ಸಂಬಳ ದೃಢವಾಗಿದೆ ("ಹೌದು")',
  statusVerified: 'ದೃಢೀಕರಿಸಲಾಗಿದೆ',
  verifyBtn: 'ಗುಣಮಟ್ಟ ಸರಿ (A)',
  secondCheckBtn: '2ನೇ ಪರಿಶೀಲನೆ → B',
  questionsTitle: 'ಪ್ರಶ್ನೆಗಳು ಮತ್ತು ಪರಿಶೀಲನೆ',
  questionsSafeNote: 'ಪ್ರಶ್ನೆ ಕೇಳುವುದರಿಂದ ನಿಮ್ಮ ಭವಿಷ್ಯದ ಕೆಲಸ ಎಂದಿಗೂ ಕಡಿಮೆಯಾಗುವುದಿಲ್ಲ.',
  waHelperTitle: 'ವಾಟ್ಸಾಪ್ ಧ್ವನಿ ಸಹಾಯಕ',
  waHelperSubtitle: 'ನಿಮ್ಮ ಸಂದೇಶವನ್ನು ಮಾತನಾಡಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ — ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತಕ್ಷಣ ಬದಲಾಗುತ್ತದೆ.',
  waTab1: '1. ಹೊಸ ಆರ್ಡರ್',
  waTab1Desc: 'ನಾಯಕಿ ಆರ್ಡರ್ ವಿವರವನ್ನು ಧ್ವನಿ ಅಥವಾ ಪಠ್ಯದ ಮೂಲಕ ಕಳುಹಿಸುತ್ತಾರೆ.',
  waTab2: '2. ಮುಗಿದ ಕೆಲಸ',
  waTab2Desc: 'ಸದಸ್ಯೆ ತಾನು ಪೂರ್ಣಗೊಳಿಸಿದ ತುಂಡುಗಳ ಸಂಖ್ಯೆಯನ್ನು ತಿಳಿಸುತ್ತಾರೆ.',
  waTab3: '3. ನನ್ನ ಸಂಬಳ',
  waTab3Desc: '4-ಅಂಕಿಯ ಧ್ವನಿ PIN ಮೂಲಕ ಸಂಬಳವನ್ನು ಕೇಳಿ ದೃಢಪಡಿಸುತ್ತಾರೆ.',
  waTab4: '4. ಪ್ರಶ್ನೆ ಕೇಳಿ',
  waTab4Desc: 'ಭವಿಷ್ಯದ ಕೆಲಸಕ್ಕೆ ತೊಂದರೆಯಾಗದಂತೆ ಲೆಕ್ಕವನ್ನು ಮರುಪರಿಶೀಲಿಸಲು ಕೇಳುತ್ತಾರೆ.',
  waOnline: 'ಆನ್‌ಲೈನ್',
  waE2E: 'ಸಂದೇಶಗಳು ಖಾಸಗಿಯಾಗಿವೆ. ನಿಮ್ಮ ಸಂಬಳವನ್ನು ನೀವು ಮಾತ್ರ ಕೇಳಬಹುದು.',
  waPlaceholder: 'ಮಾತನಾಡಿ ಅಥವಾ ಸಂದೇಶ ಟೈಪ್ ಮಾಡಿ...',
  waListening: 'ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದೆ',
  waStopSend: 'ನಿಲ್ಲಿಸಿ ಕಳುಹಿಸಿ',
  waPlayLabel: 'ಕನ್ನಡದಲ್ಲಿ ಕೇಳಿ',
  waPlaying: 'ಕೇಳಿಸುತ್ತಿದೆ...',
  step1Title: '1. ಹೊಸ ಆರ್ಡರ್ & ಬೆಲೆ ಪರಿಶೀಲನೆ',
  step1Sub: 'ಸಾಮಗ್ರಿ ಮತ್ತು ನ್ಯಾಯಯುತ ಕೂಲಿಯನ್ನು ಪರಿಶೀಲಿಸುತ್ತದೆ.',
  step2Title: '2. ಕೆಲಸ ಹಂಚಿಕೆ',
  step2Sub: 'ಪ್ರತಿ ಸಹೋದರಿಗೆ ಕನಿಷ್ಠ ಪಾಲು ಖಚಿತ.',
  step3Title: '3. ಗುಣಮಟ್ಟ ಪರಿಶೀಲನೆ',
  step3Sub: 'ಪರೀಕ್ಷಕಿ ಪ್ರಿಯಾ ಅವರಿಂದ ಪರಿಶೀಲನೆ.',
  step4Title: '4. ಲೆಕ್ಕ & ಹಣ ಪಾವತಿ',
  step4Sub: 'ರಹಸ್ಯ ಧ್ವನಿ PIN + ಧ್ವನಿ ಒಪ್ಪಿಗೆ ("ಹೌದು").',
  activeStepBadge: 'ಚಾಲನೆಯಲ್ಲಿದೆ',
  fairPriceApprovedBadge: '✓ ನ್ಯಾಯಯುತ ಬೆಲೆ ದೃಢವಾಗಿದೆ',
  colTrackRecord: 'ಕೆಲಸದ ದಾಖಲೆ',
  colAssignedPieces: 'ಹಂಚಿದ ತುಂಡುಗಳು',
  colStatus: 'ಸ್ಥಿತಿ',
  nobodyLeftOutNote: 'ಯಾರನ್ನೂ ಹೊರಗಿಡಲಾಗುವುದಿಲ್ಲ.',
  qualityCheckCol: 'ಗುಣಮಟ್ಟ ಪರಿಶೀಲನೆ',
  payoutConfirmCol: 'ಪಾವತಿ ಮತ್ತು ದೃಢೀಕರಣ',
  rotatingCheckerLabel: 'ಪರೀಕ್ಷಕಿ',
  checkedLabel: 'ಪರಿಶೀಲಿಸಲಾಗಿದೆ',
  waitingSecondSister: '2ನೇ ಸಹೋದರಿಯ ಪರಿಶೀಲನೆಗೆ ಕಾಯುತ್ತಿದೆ',
  waitingVoicePin: 'ಧ್ವನಿ PIN ಗಾಗಿ ಕಾಯುತ್ತಿದೆ',
  provisionalLabel: 'ತಾತ್ಕಾಲಿಕ',
  confirmedCheck: 'ದೃಢವಾಗಿದೆ ✓',
  disputesCountLabel: 'ಪ್ರಶ್ನೆಗಳು',
};

const HI: AppStrings = {
  brandName: 'सखीसेतु (SakhiSetu)',
  groupName: 'कावेरी पेंगल स्वयं सहायता समूह',
  openVoiceHelper: 'व्हाट्सएप आवाज़ सहायक',
  openGroupPortal: 'समूह पोर्टल खोलें',
  openVoiceChat: 'आवाज़ चैट खोलें',
  backToHome: 'मुख्य पृष्ठ पर जाएं',
  signOut: 'लॉग आउट',
  adminConsole: 'समूह सेटिंग्स',
  liveDashboard: 'समूह डैशबोर्ड',
  openLiveDashboard: 'समूह डैशबोर्ड खोलें',
  liveSynced: 'लाइव जुड़ा हुआ',
  heroBadge: 'महिला स्वयं सहायता समूहों के लिए आवाज़ सहायक',
  heroTitle: 'आपकी अपनी आवाज़ में सही काम और ईमानदार कमाई।',
  heroSubtitle:
    'महिला स्वयं सहायता समूहों के लिए ऑर्डर की सही कीमत जांचने, काम को बराबर बांटने और हर रुपये की पुष्टि करने का आसान आवाज़ सहायक।',
  card1Title: 'सही कीमत की जांच',
  card1Desc:
    'ऑर्डर लेने से पहले कपड़े, खर्च और मजदूरी की जांच करता है ताकि समूह को कभी नुकसान न हो।',
  card2Title: 'हर बहन को बराबर मौका',
  card2Desc:
    'आधा काम सभी उपलब्ध बहनों में बराबर बंटता है और आधा समय पर काम करने वालों को मिलता है।',
  card3Title: 'आपकी कमाई, आपका गुप्त पिन',
  card3Desc:
    'परिवार में एक ही फोन होने पर भी सिर्फ आप अपने 4-अंकीय वॉइस पिन से अपनी कमाई सुन सकती हैं।',
  card4Title: 'बेझिझक सवाल पूछें',
  card4Desc:
    'अगर गिनती या भुगतान गलत लगे, तो बिना भविष्य का काम खोए जांच के लिए कह सकती हैं।',
  loginTitle: 'सखीसेतु में आपका स्वागत है',
  loginSubtitle: 'समूह के ऑर्डर, काम का हिस्सा और कमाई देखने के लिए साइन इन करें',
  quickFillRole: 'चुनें कि कौन साइन इन कर रहा है:',
  roleAdmin: 'फेडरेशन सहायक',
  roleLeader: 'प्रमुख: सुनीता देवी',
  roleMember: 'सदस्य: मीना',
  emailLabel: 'ईमेल',
  passwordLabel: 'पासवर्ड',
  continueBtn: 'आगे बढ़ें',
  signingIn: 'साइन इन हो रहा है...',
  adminTitle: 'समूह सेटिंग्स और सदस्य',
  signedInAs: 'साइन इन:',
  groupRulesTitle: 'हमारे समूह के नियम',
  groupRulesSubtitle: 'कावेरी पेंगल समूह की बहनों द्वारा मिलकर तय किए गए नियम।',
  resetDemoData: 'डेमो रीसेट करें',
  ruleWorkSharedTitle: 'काम बांटने का तरीका',
  ruleWorkSharedValue: 'आधा सबके लिए बराबर, आधा पिछले काम के आधार पर',
  ruleFreshStartTitle: 'नई शुरुआत का नियम',
  ruleFreshStartValue: 'नए सदस्य 60% से शुरू करते हैं; 3 अच्छे ऑर्डर से स्कोर फिर सुधरता है',
  ruleMinWageTitle: 'न्यूनतम मजदूरी सीमा',
  ruleMinWageValue: '₹60 / पीस',
  ruleGroupSavingsTitle: 'समूह बचत',
  ruleGroupSavingsValue: 'ऑर्डर मूल्य का 5%',
  ourGroupMembers: 'हमारे समूह की सदस्य (12 बहनें)',
  colMember: 'बहन',
  colRole: 'भूमिका',
  colSkills: 'हुनर',
  colPhonePrivacy: 'फोन सुरक्षा',
  colAvailability: 'उपलब्धता',
  sharedFamilyPhone: 'परिवार का साझा फोन (PIN सुरक्षित)',
  personalPhone: 'निजी फोन',
  available: 'काम के लिए तैयार',
  unavailableUntouched: 'छुट्टी पर (काम का रिकॉर्ड सुरक्षित)',
  groupActivityLog: 'हाल की समूह गतिविधियां',
  dashboardTitle: 'समूह डैशबोर्ड',
  workReliability: 'काम की विश्वसनीयता',
  cutting: 'कटिंग',
  stitching: 'सिलाई',
  finishing: 'फिनिशिंग',
  workspaceTitle: 'चालू ऑर्डर',
  activeOrder: 'ऑर्डर',
  sec1Title: '1. ऑर्डर खर्च और कीमत जांच',
  underpriced: 'कीमत कम है',
  safePrice: 'सही कीमत',
  labourPerPiece: 'मजदूरी / पीस',
  buyerOffer: 'खरीदार का भाव',
  safeMinPrice: 'सुरक्षित न्यूनतम भाव',
  quote15: 'सुझाया गया भाव',
  materials: 'कपड़ा और सामग्री',
  expensesSavings: 'खर्च और समूह बचत',
  totalWagePool: 'बहनों की कुल मजदूरी',
  sec2Title: '2. काम का सही बंटवारा (12 बहनें)',
  sec2Subtitle: 'आधा बराबर, आधा भरोसेमंद काम के आधार पर।',
  guaranteedMinPrefix: 'हर उपलब्ध बहन को कम से कम',
  piecesUnit: 'पीस',
  floorProtected: 'न्यूनतम हिस्सा सुरक्षित',
  reliabilityLabel: 'विश्वसनीयता',
  groupApprovalPrompt: 'समूह की मंजूरी का कारण लिखें...',
  saveGroupApproval: 'समूह मंजूरी से सेव करें',
  sec3Title: '3. गुणवत्ता जांच, कमाई और सवाल',
  calculatePay: 'कमाई जोड़ें',
  exportLokos: 'LokOS में भेजें',
  noDeliveriesYet: 'इस ऑर्डर के लिए अभी कोई पूरा काम दर्ज नहीं हुआ है।',
  statusSubmitted: 'जमा किया गया',
  statusNeedsSecondCheck: 'दूसरे सदस्य की जांच बाकी',
  statusPaidConfirmed: 'भुगतान पक्का ("हाँ")',
  statusVerified: 'जांच पूरी',
  verifyBtn: 'अच्छा (A) पास करें',
  secondCheckBtn: 'दूसरी जांच → B',
  questionsTitle: 'सवाल और जांच',
  questionsSafeNote: 'सवाल पूछने से आपका भविष्य का काम कभी कम नहीं होता।',
  waHelperTitle: 'व्हाट्सएप आवाज़ सहायक',
  waHelperSubtitle: 'अपना संदेश बोलें या लिखें — समूह डैशबोर्ड तुरंत अपडेट होगा।',
  waTab1: '1. नया ऑर्डर',
  waTab1Desc: 'प्रमुख बोलकर या लिखकर ऑर्डर की जानकारी भेजती हैं।',
  waTab2: '2. पूरा काम',
  waTab2Desc: 'सदस्य बताती हैं कि उन्होंने कितने पीस पूरे किए।',
  waTab3: '3. मेरी कमाई',
  waTab3Desc: '4-अंकीय वॉइस पिन से अपनी कमाई सुनकर पक्का करती हैं।',
  waTab4: '4. सवाल पूछें',
  waTab4Desc: 'बिना किसी नुकसान के गिनती या ग्रेड की दोबारा जांच करवाएं।',
  waOnline: 'ऑनलाइन',
  waE2E: 'संदेश निजी हैं। आपकी कमाई सिर्फ आप ही सुन सकती हैं।',
  waPlaceholder: 'बोलें या संदेश लिखें...',
  waListening: 'सुन रहा है',
  waStopSend: 'रोकें और भेजें',
  waPlayLabel: 'हिन्दी में सुनें',
  waPlaying: 'बोल रहा है...',
  step1Title: '1. ऑर्डर और सही कीमत जांच',
  step1Sub: 'कपड़े और सही मजदूरी की जांच करता है।',
  step2Title: '2. काम का सही बंटवारा',
  step2Sub: 'हर बहन को न्यूनतम हिस्सा पक्का मिलता है।',
  step3Title: '3. गुणवत्ता और गिनती',
  step3Sub: 'चेकर प्रिया द्वारा जांच की जाती है।',
  step4Title: '4. पुष्टि और भुगतान',
  step4Sub: 'गुप्त वॉइस पिन + आवाज़ से पुष्टि ("हाँ")।',
  activeStepBadge: 'चालू',
  fairPriceApprovedBadge: '✓ सही कीमत मंजूर',
  colTrackRecord: 'काम का रिकॉर्ड',
  colAssignedPieces: 'दिए गए पीस',
  colStatus: 'स्थिति',
  nobodyLeftOutNote: 'कोई भी बहन पीछे नहीं छूटती।',
  qualityCheckCol: 'गुणवत्ता जांच',
  payoutConfirmCol: 'भुगतान और पुष्टि',
  rotatingCheckerLabel: 'चेकर',
  checkedLabel: 'जांच पूरी',
  waitingSecondSister: 'दूसरी बहन की जांच बाकी',
  waitingVoicePin: 'वॉइस पिन का इंतजार',
  provisionalLabel: 'अस्थायी',
  confirmedCheck: 'पक्का ✓',
  disputesCountLabel: 'सवाल',
};

export const TRANSLATIONS: Record<LangCode, AppStrings> = {
  'en-IN': EN,
  'ta-IN': TA,
  'kn-IN': KN,
  'hi-IN': HI,
};

export function getStrings(lang: string): AppStrings {
  if (lang.startsWith('ta')) return TA;
  if (lang.startsWith('kn')) return KN;
  if (lang.startsWith('hi')) return HI;
  return EN;
}
