import type { Resources } from "./en-US";

// עברית (he-IL). Mirrors the en-US shape one-to-one (the `Resources` type fails
// on a missing or extra key). A placed item is a "קליפ", a track a "ערוץ".
// Prompts sent to an agent stay in English. Comments below are the source's.
const heIL: Resources = {
  home: {
    projects: "הפרויקטים שלי",
    search: "חיפוש פרויקט",
    search_clear: "ניקוי החיפוש",
    order_label: "מיון הפרויקטים לפי",
    order_opened: "פתיחה אחרונה",
    order_modified: "שינוי אחרון",
    order_name: "שם",
    order_duration: "אורך",
    no_match: "אין פרויקט שמתאים ל\"{{query}}\".",
    missing: "התיקייה לא נמצאה",
    card_menu: "עוד עבור {{name}}",
    rename: "שינוי שם…",
    rename_title: "שינוי שם הפרויקט",
    rename_confirm: "שינוי השם",
    duplicate: "שכפול",
    copy_suffix: "עותק",
    backups: "גיבויים אוטומטיים…",
    backups_title: "הגיבויים של {{name}}",
    backups_body: "בחרו לאיזה זמן לחזור. גם המצב הנוכחי נשמר כגיבוי.",
    backups_none: "לפרויקט הזה אין עדיין גיבויים. הם נוצרים תוך כדי עריכה.",
    backups_restore: "שחזור",
    reveal: "הצגה בתיקייה",
    delete: "מחיקה…",
    delete_title: "למחוק את הפרויקט?",
    delete_body: "\"{{name}}\" והתיקייה שלו יעברו לסל המיחזור, ומשם אפשר להחזיר אותם.",
    delete_confirm: "העברה לסל המיחזור",
    change_failed: "{{name}} לא השתנה: {{detail}}",
  },
  header: {
    menu: "תפריט",
    project_name: "שם הפרויקט",
    project_name_hint: "לחיצה לשינוי שם הפרויקט",
    saved: "נשמר",
    saved_at: "נשמר אוטומטית בשעה {{time}}",
    saving: "שומר…",
    save_failed: "לא נשמר",
    layout: "תצוגה",
    layout_hint: "סידור המסכים",
    layout_default: "רגילה",
    layout_vertical: "סרטון לאורך",
    layout_timeline: "דגש על ציר הזמן",
    layout_captions: "כתוביות",
    layout_claude: "Claude",
    layout_mine: "הסידורים שלי",
    shortcuts: "קיצורי מקלדת",
    search: "חיפוש ופקודות",
    claude: "Claude",
    export: "ייצוא",
    language: "שפה",
    reset_layout: "איפוס תצוגה",
    reset_layout_hint: "החזרת כל המסכים למקום המקורי",
    ask_claude: "לבקש מ-Claude",
    light: "מצב בהיר",
    dark: "מצב כהה",
    settings: "הגדרות",
  },
  chat: {
    live: "Claude {{step}}",
    live_count: "פעולה {{number}}",
    empty: "כתבו מה לשנות, וראו את זה קורה בציר הזמן.",
    placeholder: "מה לערוך?",
    send: "שליחה",
    stop: "עצירה",
    new: "צ'אט חדש",
    copy: "העתקה",
    working: "עובד על זה",
    stopped: "נעצר. מה שכבר שונה נשאר, ואפשר לבטל אותו.",
    undo: "ביטול השינויים האלה",
    redo: "החזרת השינויים",
    undo_stale: "ערכתם מאז, אז השתמשו בביטול שבסרגל.",
    model: {
      label: "מודל Claude",
      sonnet: "Sonnet · מהיר, לרוב העריכות",
      opus: "Opus · למשימות מסובכות",
      haiku: "Haiku · הקל והזול ביותר",
      fable: "Fable · תלוי בתוכנית שלך",
    },
    ran: "רץ עם {{model}} · מאמץ {{effort}}",
    effort: {
      label: "רמת מאמץ",
      option: "מאמץ: {{level}}",
      low: "נמוך",
      medium: "בינוני",
      high: "גבוה",
      xhigh: "גבוה מאוד",
      max: "מקסימלי",
      hint: "מאמץ גבוה יותר חושב יותר זמן וצורך יותר מהמכסה שלך.",
    },
    voice: {
      dictate: "הכתבה",
      talk: "שיחה קולית",
      cancel: "ביטול",
      done: "סיום והפיכה לטקסט",
      recording: "מקליט",
      transcribing: "מתמלל…",
      done_talking: "סיימתי לדבר",
      skip: "דילוג",
      resume: "להמשיך לדבר",
      end: "סיום השיחה",
      phase: {
        idle: "רגע…",
        listening: "מקשיב, דברו",
        transcribing: "מתמלל…",
        working: "Claude עובד…",
        speaking: "Claude מדבר",
        paused: "השיחה בהפסקה",
      },
      no_voice: "אין במחשב קול עברי, לכן התשובה מופיעה רק בכתב. אפשר להוסיף קול בהגדרות Windows: שעה ושפה > דיבור > הוספת קולות > עברית.",
      problem: {
        no_model: "כדי לדבר צריך מודל תמלול. לעברית בחרו ivrit.ai Turbo: חינם, רץ על המחשב, הורדה של 1.6GB.",
        mic: "אין גישה למיקרופון. בדקו שמיקרופון מחובר ושההרשאה פתוחה בהגדרות הפרטיות של המחשב.",
        failed: "התמלול נכשל.",
        nothing_heard: "לא שמעתי מילים. נסו שוב, קרוב יותר למיקרופון.",
      },
      open_settings: "פתיחת הגדרות תמלול",
    },
    suggestion: {
      pauses: "תוריד את השתיקות מהסרטון",
      captions: "תוסיף כתוביות אוטומטיות",
      style: "תעשה כתוביות שהמילה הנאמרת צהובה",
      title: "תוסיף כותרת בהתחלה",
    },
    setup: {
      missing: "הצ'אט צריך את Claude Code במחשב הזה. התקנה חד-פעמית:",
      signed_out: "Claude Code מותקן. נשאר להתחבר פעם אחת:",
      api_billing: "Claude Code מחובר לחשבון API בתשלום לפי שימוש. הצ'אט משתמש רק במנוי שלכם:",
      error: "Claude Code לא ענה:",
      open_powershell: "פתחו PowerShell (תפריט התחל, לכתוב PowerShell).",
      open_terminal: "פתחו מסוף.",
      install: "התקנה:",
      login: "התחברות עם חשבון Claude:",
      then_retry: "חזרו לכאן ולחצו \"בדיקה חוזרת\".",
      retry: "בדיקה חוזרת",
    },
    fault: {
      missing: "Claude Code לא נמצא במחשב.",
      signed_out: "Claude Code לא מחובר לחשבון.",
      api_billing: "Claude Code מחובר לחשבון בתשלום לפי שימוש, לכן לא נשלח כלום.",
      usage_limit: "הגעתם למגבלת השימוש של Claude. נסו שוב אחרי שהיא מתאפסת.",
      overloaded: "Claude עמוס כרגע. נסו שוב בעוד דקה.",
      outdated: "Claude Code ישן. הריצו \"claude update\" ונסו שוב.",
      editor_unreachable: "הצ'אט לא הצליח להתחבר לעורך. סגרו את התוכנה ופתחו שוב.",
      failed: "משהו השתבש.",
    },
    step: {
      read: "מסתכל על הפרויקט",
      pauses: "מסיר שתיקות",
      captions: "עובד על הכתוביות",
      captionLook: "מעצב כתוביות",
      add: "מוסיף לציר הזמן",
      delete: "מוחק",
      cut: "חותך",
      move: "מזיז קטעים",
      effect: "אפקטים",
      transition: "מעברים",
      animate: "מוסיף תנועה",
      audio: "עובד על השמע",
      import: "מייבא מדיה",
      export: "מייצא",
      check: "בודק את התמונה",
      show: "מראה לך איפה",
      edit: "עורך",
    },
  },
  caption_looks: {
    hebrew_on: "תמלול: ivrit.ai, מודל העברית",
    current_model: "מודל התמלול: {{name}}",
    finish_setup: "השלמת ההתקנה",
    use_hebrew: "שימוש במודל העברית",
    download_hebrew: "הורדת מודל העברית (1.5GB)",
    transcribe: "כתוביות אוטומטיות",
    pick_clip: "קודם בחרו בציר הזמן קטע עם דיבור.",
    tab_styles: "סגנונות",
    tab_fonts: "פונטים",
    tab_motion: "תנועה",
    for_next: "מה שתבחרו כאן יוחל על הכתוביות הבאות.",
    fonts_hebrew: "עברית",
    fonts_latin: "אנגלית",
    no_motion: "ללא",
  },
  edit_toolbar: {
    beats: "פעימות",
    beats_hint: "סימון הפעימות על המוזיקה והצמדה אליהן",
    hover_scrub: "תצוגה בריחוף",
    hover_scrub_hint: "מציג בנגן את מה שמתחת לעכבר",
    pick_clip: "בחרו קטע בציר הזמן כדי לראות את הכלים שלו",
    to_playhead: "לפס",
    to_playhead_hint: "חזרה למקום שבו נמצא הפס הכתום",
    zoom_slider: "זום לציר הזמן",
    rows_shorter: "שורות נמוכות",
    rows_taller: "שורות גבוהות",
    keyframe: "קייפריים",
    keyframe_hint: "נועל את המיקום, הגודל והשקיפות (או העוצמה) בנקודה הזו",
    all_tools: "כל הכלים",
    scroll_back: "כלים קודמים",
    scroll_forward: "עוד כלים",
    add_text: "טקסט",
    add_color: "שכבת צבע",
    needs_clip_under_playhead: "בחרו קטע ושימו עליו את קו העריכה",
    group: {
      cut: "חיתוך",
      picture: "תמונה",
      time: "זמן ושמע",
      layers: "טקסט ושכבות",
      arrange: "ארגון",
      mark: "סימון ותצוגה",
    },
    select: "בחירה",
    undo: "ביטול",
    redo: "שחזור",
    blade: "גזירה",
    split: "פיצול",
    trim_start: "חיתוך שמאל",
    trim_end: "חיתוך ימין",
    delete: "מחיקה",
    mirror: "מראה",
    rotate: "סיבוב",
    crop: "חיתוך תמונה",
    freeze: "הקפאה",
    reverse: "היפוך",
    speed: "מהירות",
    ai: "צ'אט AI",
    ai_hint: "לכתוב ל-Claude מה לערוך",
    beat: "לפי הקצב",
    transcribe: "תמלול",
    extract_audio: "חילוץ שמע",
    attributes: "מאפיינים",
    attributes_hint: "העתקה והדבקה של מאפייני קליפ",
    marker: "סימנייה",
    record: "הקלטה",
    magnet: "הצמדת קטעים",
    magnet_hint: "מגנט לערוץ הראשי: בלי רווחים, הקטעים הבאים נצמדים",
    snap: "הידבקות",
    snap_hint: "קו העריכה וקצות הקטעים נדבקים להתחלה ולסוף של קטעים",
    link: "קישור",
    link_hint: "קטעים מקושרים זזים יחד",
    zoom_out: "הקטנה",
    zoom_in: "הגדלה",
    zoom_fit: "התאמה",
    label: "כלי עריכה",
    needs_picture: "בחרו קטע עם תמונה",
    needs_video_under_playhead: "שימו את קו העריכה על קטע וידאו",
    needs_video: "בחרו קטע וידאו",
    needs_clip: "בחרו קטע",
    needs_music: "בחרו קטע מוזיקה",
    needs_sound: "בחרו קטע עם שמע",
    export: "ייצוא",
  },
  text_panel: {
    add: "הוספת טקסט",
    plain: "טקסט רגיל",
    sample: "טקסט",
    graphics: "גרפיקה",
    motifs: "אנימציות",
    color: "שכבת צבע",
  },
  audio_panel: {
    import: "ייבוא שמע",
    voiceover: "קריינות",
    record: "הקלטה",
  },
  project_details: {
    name: "שם",
    aspect: "יחס תצוגה",
    resolution: "רזולוציה",
    fps: "קצב פריימים",
    duration: "משך",
    edit: "עריכה",
  },
  resources: {
    memory: "יעד זיכרון",
    memory_hint: "שולט במטמונים ובהיקף העיבוד. כשהזיכרון בלחץ, התוכנה מפחיתה עבודת רקע; ייתכנו שיאים קצרים.",
    processing: "עוצמת עיבוד",
    processing_hint: "רמה גבוהה מסיימת את העיבוד מהר יותר, אבל משאירה פחות משאבים לתוכנות אחרות.",
    low: "שימוש נמוך במשאבים", balanced: "מאוזן", high: "ביצועים גבוהים",
    disk: "מקום למטמון זמני",
    disk_hint: "מקום לתמונות ממוזערות, פריימים של אנימציות, צורות גל ומטמוני אפקטי שמע, שאפשר ליצור מחדש. מדיית המקור, המודלים וקובצי הפרויקט נשמרים. ברירת המחדל: 10% מהגודל הכולל של הכונן (4–64 GiB).",
    background: "להמשיך עיבוד ברקע בזמן ניגון",
    background_hint: "כשכבוי, משימות מדיה חדשות ממתינות עד שהניגון נעצר. משימות שכבר רצות מסתיימות כרגיל.",
    preview_during_export: "תצוגה מקדימה בזמן ייצוא (בטא)",
    preview_during_export_hint: "ניגון וגרירה בציר הזמן (לקריאה בלבד) בזמן הקידוד. התצוגה עשויה להיות מוגבלת לפי המשאבים הפנויים.",
    constrained: "הזיכרון בלחץ. עיבוד חדש ממתין עד שהעבודה הנוכחית תסתיים.",
    normal: "יש משאבים פנויים.", usage: "זיכרון התוכנה: בערך {{used}} GiB.", waiting: "{{count}} משימות בהמתנה.",
  },
  hardware: {
    "probe_heading": "האצת פענוח וקידוד",
    "test_complete": "הבדיקה הסתיימה",
    "current_decode_device": "התקן הפענוח הנוכחי",
    "decode_idle": "אין כרגע פענוח פעיל",
    "decode_cpu": "מעבד (פענוח בתוכנה)",
    "decode_browser": "פענוח של הדפדפן (ההתקן לא דווח)",
    "decode_system": "מפענח הווידאו של המערכת",
    "decode_device_unknown": "פענוח בחומרה (ההתקן לא אומת)",
    "decode_session_scope": "מפענחי תצוגה פתוחים; הם עשויים להישאר מוקצים גם בהשהיה.",
    "open_diagnostics": "אבחון חומרה",
    "diagnostics_title": "אבחון חומרה",
    "diagnostics_devices": "התקני גרפיקה",
    "render_nodes": "נתיבי התקני רינדור",
    "hardware_rendering": "מואץ בחומרה",
    "preview_decode": "פענוח בחומרה לתצוגה מקדימה",
    "export_encode": "קידוד בחומרה לייצוא",
    "support_available": "זמין בבדיקה הזו",
    "partial_support": "חלק מהפורמטים זמינים",
    "test_incomplete": "הבדיקה לא הושלמה",
    "browser_media": "מצב המדיה בדפדפן",
    "video_decode": "פענוח וידאו בדפדפן",
    "video_encode": "קידוד וידאו בדפדפן",
    "software_processing": "עיבוד בתוכנה",
    "browser_media_scope": "מצב התכונות בדפדפן, לא בדיקה לפי פורמט. ההאצה בתצוגה ובייצוא נבדקת בנפרד למטה.",
    "render_device": "מתאם רינדור",
    "render_unresolved": "לא ניתן היה להתאים את מתאם הרינדור להתקן יחיד.",
    "probe_device_unresolved": "התקן הבדיקה לא זוהה",
    "no_devices": "לא זוהו התקני גרפיקה.",
    "memory_dedicated": "זיכרון גרפי ייעודי",
    "memory_shared": "זיכרון גרפי",
    "memory_local": "זיכרון גרפי מקומי לפי הדרייבר",
    "memory_unknown": "זיכרון גרפי",
    "device_memory_used": "זיכרון התקן בשימוש (כל התוכנות)",
    "device_memory_free": "זיכרון התקן פנוי",
    "driver": "דרייבר",
    "identity_source": "מקור זיהוי ההתקן",
    "memory_source": "מקור מדידת הזיכרון",
    "source_nvml": "דרייבר NVIDIA",
    "source_amdgpu": "דרייבר AMD",
    "source_drm": "דרייבר גרפי של Linux",
    "source_pci-ids": "מאגר התקני PCI מקומי",
    "source_electron": "Electron",
    "source_device-id": "מזהה התקן",
    "source_unknown": "לא זמין",
    "render_heading": "רינדור",
    "acceleration_heading": "האצת וידאו בחומרה",
    "compositing": "הרכבת הממשק ב-GPU",
    "enabled": "מופעל",
    "disabled": "לא מופעל",
    "testing": "בודק…",
    "detect": "בדיקת האצה",
    "refresh": "רענון חומרה",
    "probe_scope": "בודק פענוח לתצוגה וקידוד לייצוא בדגימות קצרות. נבדקת תמיכה בפורמטים, לא מהירות הניגון.",
    "decode_heading": "פענוח תצוגה במנוע הרגיל",
    "encode_heading": "קידוד ייצוא ב-FFmpeg",
    "decode_scope": "בדיקת התצוגה מכסה H.264, HEVC ו-VP9 ב-8 ביט. ב-Linux הפריימים מועתקים דרך זיכרון המערכת. פענוח בייצוא משתמש כרגע בתוכנה.",
    "memory_scope": "זיכרון ההתקן כולל את כל התוכנות. הוא נמדד בנפרד מהשימוש של Blink Editor.",
    "sampled_at": "נבדק לאחרונה: {{time}}",
    "stale": "מוצגת קריאת החומרה האחרונה; מידע עדכני אינו זמין.",
    "probe_details": "פרטים טכניים",
    "status_available": "הבדיקה עברה",
    "status_software": "רינדור בתוכנה",
    "status_unavailable": "לא זמין",
    "status_not-tested": "לא נבדק",
    "reason_permission-denied": "הגישה להתקן נדחתה",
    "reason_driver-unavailable": "הדרייבר או ההתקן לא זמינים",
    "reason_component-unavailable": "רכיב נדרש של התוכנה לא זמין",
    "reason_unsupported": "אין מנוע נתמך זמין",
    "reason_timeout": "הזיהוי לקח יותר מדי זמן; נסו שוב כשהמערכת פנויה",
    "reason_probe-failed": "הבדיקה לא הסתיימה בהצלחה",
    "reason_resource-busy": "משאבי התוכנה תפוסים; נסו שוב כשהעבודה הנוכחית תסתיים",
    "reason_unknown": "המדידה הזו לא זמינה",
    "cpu": "מעבד",
    "cpu_processors": "{{count}} מעבדים לוגיים",
  },
  performance: {
      "shared_gpu_memory": "משתמש בזיכרון משותף",
      "unknown": "לא ידוע",
      "hardware_ram": "זיכרון",
      "hardware_heading": "המחשב הזה",
      "buffer_frames_hint": "יותר פריימים צורכים יותר זיכרון GPU",
      "buffer_frames": "פריימים בזיכרון לכל וידאו",
      "decoder_limit_hint": "0 מבטל פענוח ב-GPU",
      "decode_manual": "הגדרות פענוח: ידניות",
      "heading": "ביצועים",
      "budgets_heading": "שימוש במשאבים",
      "budget_cache_mib": "מטמון תצוגה מקדימה",
      "budget_cache_mib_hint": "וידאו, אנימציה, תמונות ממוזערות וצורות גל",
      "budget_gpu_buffer_mib": "תקציב זיכרון GPU",
      "budget_gpu_buffer_mib_hint": "העברת פריימים בלבד; לא כולל שימוש אחר בזיכרון הגרפי",
      "budget_legacy": "בשימוש הגדרות ישנות. עריכת תקציב עוברת להקצאה משותפת.",
      "restore_defaults": "שחזור ברירות מחדל",
      "save_failed": "השמירה נכשלה. השינוי לא נכנס לתוקף.",
      "retry_save": "ניסיון שמירה נוסף",
      "activation": "המטמונים מתפנים בהדרגה; שינויי עיבוד חלים על משימות ומפענחים חדשים.",
      "details_heading": "פרטי שימוש במשאבים",
      "resources_unavailable": "מצב המשאבים לא זמין כרגע.",
      "system_memory": "זיכרון מערכת: {{memory}} GiB",
      "budget_gpu_usage": "מאגרי העברת טקסטורות משותפים: {{used}} / {{limit}} MiB",
      "allocation_cache_hint": "חלוקת בסיס של המטמון (מקום פנוי משותף)",
      "cache_usage": "מטמון משוער: {{used}} / {{limit}} MiB (כולל מטמונים בזיכרון הגרפי)",
      "allocation_decode_count": "מגבלת מפענחים במקביל",
      "allocation_capacity": "תקציב פיקסלים נוכחי לפענוח",
      "decode_legacy": "הגדרות פענוח: ישנות",
      "decode_tested": "הגדרות פענוח: לפי בדיקת המחשב",
      "decode_baseline": "הגדרות פענוח: ברירת מחדל, לא נבדק במחשב הזה",
      "test_heading": "בדיקת המחשב (ניסיוני)",
      "test_scope": "בדיקת ניגון כמה סרטוני H.264 4K/60 בו זמנית.",
      "test_start": "הרצת בדיקת ביצועים",
      "test_cancel": "ביטול הבדיקה",
      "test_apply": "שמירת ההמלצה",
      "test_applied": "ההמלצה נשמרה",
      "test_progress": "בודק… {{count}}/8 עומסים נמדדו",
      "test_preparing": "מכין מדיית בדיקה… ההרצה הראשונה עשויה לקחת כמה דקות.",
      "test_complete": "עבר: עד {{count}} סרטוני 4K.",
      "test_conservative": "היעד לסרטון יחיד לא הושג. המלצה שמרנית בלבד.",
      "test_failed": "הבדיקה נכשלה. נסו שוב.",
      "test_cancelled": "הבדיקה בוטלה.",
      "test_windows": "הבדיקה דורשת כרגע Windows.",
      "test_missing": "FFmpeg או FFprobe חסרים בהתקנה הזו.",
      "test_record": "{{date}} · v{{version}} · {{count}} סרטונים עברו",
      "test_record_conservative": "{{date}} · v{{version}} · המלצה שמרנית",
      "test_record_budgets": "מטמון {{cache}} MiB · מאגרי העברה משותפים {{gpu}} MiB",
      "test_stale": "ההתקן או התוכנה השתנו. הריצו בדיקה חדשה.",
      "restore_tested": "החלת פרופיל הבדיקה",
      "clear_test": "ניקוי תוצאת הבדיקה",
      "preview_gpu_pool_slots": "מאגרים משותפים לכל וידאו",
      "frame_ring_mib": "מטמון פריימים של וידאו",
      "motif_cache_mib": "מטמון פריימים של אנימציה",
      "filmstrip_cache_mib": "מטמון תמונות ממוזערות",
      "waveform_cache_mib": "מטמון צורות גל",
      "unit_frames": "פריימים",
      "unit_videos": "סרטונים",
      "unit_megapixels": "מגה-פיקסלים"
  },
  retime: {
    slider: "שינוי מהירות בגרירה",
    "title": "שינוי מהירות",
    "refused": "{{reason}}",
    "details": {
      "collision": "\"{{clip}}\" יעלה על \"{{blocking}}\". קצרו את המשך או הגבירו את המהירות.",
      "collision_limits": "\"{{clip}}\" יעלה על \"{{blocking}}\". משך מרבי: {{duration}}; מהירות מזערית: ≈{{rate}}×.",
      "transition": "השינוי הזה יבטל את תקינות המעבר \"{{transition}}\". המשך שלו ושל הקליפים הסמוכים חייב להישאר קבוע.",
      "locked": "בטלו את נעילת \"{{clip}}\" והערוץ שלו.",
      "silence_padded": "\"{{clip}}\" מנגן שקט מעבר לסוף הקובץ. חתכו את השקט לפני שינוי המהירות."
    },
    "conflicts": {
      "EmptyTargets": "בחרו לפחות קליפ אחד.",
      "LayerMissing": "קליפ שנבחר כבר לא קיים.",
      "Locked": "בטלו את נעילת הקליפ שנבחר והערוץ שלו.",
      "UnsupportedContent": "בחרו וידאו, שמע, תמונות מונפשות, מוטיבים או קבוצות.",
      "NestedTargets": "בחרו את הקבוצה או את התוכן שלה, לא את שניהם.",
      "InvalidSnapshot": "התזמון של הקליפ לא תקין.",
      "InvalidTarget": "הזינו מהירות או משך חיוביים.",
      "Numeric": "התזמון המבוקש חורג מהדיוק הנתמך.",
      "DurationTooShort": "המשך חייב להיות לפחות פריים אחד.",
      "Transition": "השינוי הזה יבטל את תקינות מעבר קיים.",
      "Collision": "המשך החדש חופף לקליפ אחר. קצרו אותו או הגבירו את המהירות.",
      "SilencePadded": "השמע הזה מנגן שקט מעבר לסוף הקובץ. חתכו את השקט לפני שינוי המהירות."
    },
    "rate": "מהירות",
    "duration": "משך יעד",
    "reset": "איפוס ל-1×",
    "pitch": "שמירה על גובה הצליל",
    "hint": "שינוי המשך על ידי שינוי המהירות, בלי לשנות את טווח התוכן."
  },
  crop: { title: "חיתוך מסגרת", edit: "חיתוך מסגרת בתצוגה", done: "סיום החיתוך (Enter / Esc)", reset: "איפוס חיתוך", unavailable: "בחרו קליפ וידאו גלוי ולא נעול בתצוגה כדי לחתוך את המסגרת" },
  layer_scale: { menu_title: "פעולות תצוגה", fit: "התאמה לפריים", fill: "מילוי הפריים", original: "שחזור הגודל המקורי" },
  number_field: {
    range: "טווח {{min}}–{{max}}",
    min_only: "מינימום {{min}}",
    max_only: "מקסימום {{max}}",
  },
  fonts: {
    app_default: "ברירת המחדל של התוכנה (Liberation Sans / Noto Sans SC)",
    motif_default: "ברירת המחדל של המוטיב",
    loading: "טוען גופנים מותקנים…",
    load_failed: "לא ניתן לטעון את הגופנים המותקנים.",
    retry: "ניסיון נוסף",
  },
  text_correction: {
    title: "תיקון טקסט", script: "טקסט מקור", placeholder: "הדביקו כאן את הטקסט המקורי…",
    saved_with_project: "נשמר עם הפרויקט. החלת התיקון מפצלת או מאחדת כתוביות לפי שורות וסופי משפטים בטקסט, ומעריכה נקודות חיתוך כשאין תזמון לפי מילים.",
    scope: "החלה על", selected: "הכתוביות שנבחרו ({{count}})", all: "כל הכתוביות בקומפוזיציה ({{count}})",
    apply_selected: "תיקון {{count}} כתוביות שנבחרו", apply_all: "תיקון כל {{count}} הכתוביות",
    clear: "ניקוי הטקסט", close: "סגירה", running: "מתקן…", locked: "בטלו את נעילת הכתוביות כדי לתקן את הטקסט.",
    completed: "תיקון הטקסט הסתיים ({{count}} כתוביות השתנו)",
  },
  models: {
    current_label: "המודל הנוכחי", none_selected: "ללא", none_active: "לא נבחר מודל",
    switch_hint: "בחרו מודל כדי להחליף אוטומטית. הורדה והתקנה ראשונה דורשות צעד נוסף.",
    current_provider_label: "הספק הנוכחי",
    voiceover_switch_hint: "בחרו ספק כדי להחליף. מפתח ה-API שלו ייבדק קודם.",
    voiceover_none_active: "לא נבחר ספק",
    voiceover_empty_hint: "הקריינות כבויה עד שתבחרו ספק ותזינו מפתח API.",
    needs_download: "נדרשת הורדה…", needs_configuration: "נדרשת הגדרה…", setup_model: "הגדרת {{name}}",
    custom: "מותאם אישית", add_model: "הוספת מודל מותאם…", edit_model: "הגדרות מודל…",
    custom_type_hint: "בחרו את המתאם שמתאים למודל או לשירות.",
    add_use: "הוספה ושימוש", configure_use: "הגדרה ושימוש",
    files_missing: "קבצים מקומיים חסרים. בדקו את הגדרות המודל.",
    local: "מקומי", online: "מקוון", online_model: "מודל מקוון",
    current: "בשימוש", ready: "מוכן", not_verified: "לא אומת", not_downloaded: "לא הורד",
    downloading: "מכין הורדות…", verifying: "בודק מודל…", error: "ההכנה נכשלה",
    needs_components: "נדרש רכיב הרצה של Windows", installing_components: "מתקין רכיבי הרצה…",
    note_ivrit_turbo: "מודל עברית בגודל 1.5 GB, שיורד רק אם בוחרים בו. על מעבד של מחשב נייד התמלול עלול להימשך פי כמה מאורך הקטע. הוא רץ ברקע ואפשר לבטל אותו.",
    install_components: "התקנת רכיבי הרצה", download_size: "הורדה: {{size}}", unsupported: "הורדות אוטומטיות לא זמינות בפלטפורמה הזו. הוסיפו מודל מותאם עם קבצים מקומיים.",
    cpu_state: "אומת על המעבד · העיבוד עשוי להיות איטי יותר", online_notice: "שמירה או שימוש שולחים בקשת בדיקה קטנה שעשויה להיות כרוכה בתשלום. העיבוד שולח מדיה לשירות הזה.",
    download_use: "הורדה ושימוש", retry: "ניסיון נוסף", cancel: "ביטול",
    name: "שם המודל המותאם",
    device_auto: "אוטומטי (ריק); cpu או מזהה התקן", restore: "שחזור ההגדרה האוטומטית",
    custom_identity: "שינוי הקבצים או הכתובת של מודל מובנה יוצר מודל מותאם בשם חדש. ההגדרה המובנית נשמרת.",
    remove: "הסרת הרשומה המותאמת", confirm_remove: "אישור הסרה",
    empty_hint: "בחרו מודל מהרשימה כשצריך. מודלים יורדים רק אחרי אישור.",
    edit: "עריכה",
    editor_hint: "ההגדרות נבדקות לפני השמירה. סגירת החלון לא עוצרת הכנה שכבר רצה.",
    save: "שמירת הגדרות",
    add_only: "הוספה בלי לבחור",
    download_save: "הורדה ושמירה",
    details: "הצגת התקדמות",
    clear_downloads: "ניקוי הורדות",
    clear_hint: "הסרת ההורדות של המודל הזה. קבצים משותפים למודלים אחרים וקבצים שבחרתם בעצמכם נשמרים.",
    remove_hint: "הסרת ההגדרה המותאמת ומפתח ה-API השמור. הקבצים המקומיים נשמרים.",
    active_remove_hint: "המודל הזה נבחר כרגע. אחרי ההסרה לא יהיה מודל נבחר.",
    analysis_options: "אפשרויות ניתוח וידאו",
    openai_speech_hint: "OpenAI Whisper משתמש בשירות הרשמי של OpenAI ובמודל הקבוע whisper-1. נדרש רק מפתח API; אין תמיכה בכתובות שרת מותאמות.",
    openai_voiceover_hint: "משתמש בשירות הרשמי של OpenAI. מפתח אחד משמש לתמלול ולקריינות.",
    elevenlabs_hint: "מפתח ElevenLabs אחד משמש לתמלול ולקריינות. הוא צריך הרשאות Text to Speech,‏ Voices (read)‏ ו-Speech to Text.",
    voiceover_model: "מודל",
    vision_local_hint: "השתמשו בקובץ הרצה llama-mtmd תואם, מודל GGUF ומקרן mmproj תואם. נדרשים שני קובצי המודל.",
    funasr_hint: "השתמשו בקובץ הרצה sherpa-onnx, מודל ONNX תואם וקובץ ה-tokens שלו.",
    whisper_hint: "השתמשו בקובץ הרצה whisper.cpp ובקובץ מודל Whisper תואם.",
    key_optional: "לא חובה לשירותים בלי אימות",
    model_optional: "לא חובה — רוב שרתי התמלול מגישים מודל אחד",
    speech_endpoint_hint: "כל שרת תמלול תואם OpenAI. ל-whisper.cpp הפעילו whisper-server עם --inference-path /v1/audio/transcriptions, או הזינו את כתובת /inference שלו.",
    endpoint_timeout: "זמן קצוב לבקשה (שניות)",
    endpoint_timeout_hint: "השאירו ריק לאוטומטי: ההמתנה גדלה לפי גודל הבקשה. הגדילו עבור שרת עצמי איטי.",
    endpoint_frames_per_request: "פריימים לבקשה",
    endpoint_concurrency: "בקשות במקביל",
    endpoint_batching_hint: "השאירו ריק ל-16 פריימים, בקשה אחת בכל פעם. קליפ ארוך נשלח בכמה בקשות בקצב הדגימה שבחרתם; מודל עם הקשר גדול יכול לקבל יותר פריימים, ושרת שתומך באצוות יכול לקבל כמה במקביל.",
  },
  motion_path: {
    conversion_calculating:"מחשב תצוגה מקדימה… אפשר להמשיך לערוך או לבטל.",
    conversion_ready:"התצוגה עודכנה. לחצו החלה כדי לשמור את ההמרה.",
    conversion_limited:"התצוגה עודכנה, אבל יעד הדיוק לא הושג.",
    conversion_applying:"מחיל המרה…",
    conversion_unavailable:"פתחו קומפוזיציה כדי לחשב את ההמרה.",
    conversion_failed:"לא ניתן לחשב את התצוגה. שנו את ההגדרות או פתחו את ההמרה מחדש.",
    conversion_apply_failed:"לא ניתן להחיל את ההמרה. התצוגה נשמרה; נסו להחיל שוב.",
    conversion_tolerance_error:"יעד הדיוק לא הושג. קצרו את הטווח או הגדילו את שגיאת היעד.",
    conversion_details:"על ההמרה הזו",
    conversion_range_note:"נשמרת רק התנועה בטווח הזה; מחוצה לו המיקום נשאר בנקודות הקצה.",
    node:"נקודת מסלול", choose_node:"בחרו נקודה…", node_progress:"נקודה {{index}} · {{progress}}",
    arrive_here:"להגיע לנקודה בזמן הנוכחי",
    arrival_caption:"הגדרת פריים מפתח להתקדמות בראש הניגון.",
    insert_caption:"לחצו פעמיים על המסלול כדי להוסיף נקודה.",
    arrival_hint:"הוספה או עדכון של פריים מפתח להתקדמות בראש הניגון. מפתחות קיימים נשמרים.",
    arrival_outside:"הזיזו את ראש הניגון לתוך הקליפ כדי להגדיר פריים הגעה.",
    // `mode_xy` / `mode_path` are the position mode switcher's segments, and
    // `mode_xy` doubles as the caption on the X|Y value row it governs.
    mode_xy:"XY", mode_path:"מסלול",
    path:"מסלול", nodes:"{{count}} נקודות", node_of:"נקודה {{index}} / {{count}}",
    node_mode:"צומת מרחבי", select_node:"בחרו נקודה במסלול כדי לערוך אותה", mode_corner:"פינה", mode_smooth:"חלק", mode_auto:"החלקה אוטומטית", insert:"הוספה אחרי הנקודה",
    insert_hint:"לחצו פעמיים על המסלול להוספה בלי לשנות את צורתו. צמתים אוטומטיים סמוכים הופכים לחלקים כדי לשמור את הידיות.",
    start_frame:"פריים התחלה (מקומי)", end_frame:"פריים סיום (כולל)", every_frames:"מרווח פריימים מרבי", samples_used:"מפתחות לכל מאפיין", range_error:"הטווח חייב להישאר בתוך הקליפ.",
    tolerance:"שגיאת יעד (פיקסלים)", nodes_used:"{{count}} צמתי מסלול",
    jump_error:"בטווח יש קפיצת מיקום מיידית. המירו טווחים בנפרד או השאירו את המצב הנוכחי.",
    conversion_method:"שיטת המרה", editable_curves:"עקומות לעריכה", frame_bake:"אפייה לפריימים",
    axis_keys:"X: {{x}} מפתחות · Y: {{y}} מפתחות",
    conversion_range_error:"בחרו טווח תקין עם קצב פריימים תואם מיקרו-שניות.",
    conversion_options_error:"בחרו יעד של 0.05 פיקסלים לפחות ומרווח פריימים שלם וחיובי.",
    conversion_capacity_error:"ההמרה חורגת מ-4096 מפתחות למאפיין או מהזיכרון הפנוי. קצרו את הטווח או הקלו את יעד השגיאה.",
    node_limit:"128 צמתים לא מספיקים ליעד. תצוגה בלבד: קצרו את הטווח או הקלו את היעד.",
    key_limit:"מגבלת 4096 המפתחות לא מאפשרת לעמוד ביעד. תצוגה בלבד: קצרו את הטווח או הקלו את היעד.",
    frame_grid:"רשת הפריימים הנוכחית לא מאפשרת לעמוד ביעד. תצוגה בלבד: הקלו את היעד או השאירו את המצב הנוכחי.",
    create:"יצירת מסלול תנועה", edit:"עריכת מסלול", show:"הצגת מסלול התנועה", done:"סיום",
    add:"הוספת נקודה", curve:"קו / עקומה", remove:"הסרת נקודה",
    anchor:"נקודת העיגון המסומנת עוקבת אחרי המסלול. בחרו נקודה כדי לערוך את הידיות שלה.",
    corner:"נקודת העיגון המסומנת עוקבת אחרי המסלול.",
    to_path:"המרת XY למסלול…", to_xy:"המרה ל-XY…", apply:"החלת ההמרה", cancel:"ביטול",
    error:"שגיאת מיקום שנמדדה: {{error}} פיקסלים ({{count}} בדיקות)",
    conversion_note:"נשמר רק הטווח שנבחר; מחוצה לו התוצאה נשארת קבועה. עקומות לעריכה משתמשות במעט מפתחות ושומרות צירים קבועים סטטיים. אפייה לפריימים שומרת מפתחות במרווחים קבועים ומוסיפה כשצריך. השגיאה נמדדת בפריימים, ברבעי פריים ובגבולות מפתחות, ואינה מובטחת ברציפות. קפיצות מיקום מיידיות נדחות.",
  },
  app: {
    title: "Blink Editor",
    core_error: "שגיאת ליבה: {{error}}",
    window_title: "Blink Editor — {{name}}",
  },
  splash: {
    starting: "מתחיל בדיקות מערכת…",
    checking: "בודק: {{items}}",
    check_separator: " ·",
    resolving_project: "בודק את פרויקט ההפעלה…",
    ready: "מוכן",
    check: {
      evaluation_runtime: "מנוע החישוב",
      motif_capture_runtime: "סביבת הלכידה של מוטיבים",
      motif_catalog: "קטלוג המוטיבים",
      motif_catalog_listener: "מאזיני המוטיבים",
    },
  },
  keyframe: {
    stopwatch_enable: "הנפשת המאפיין (הוספת פריים מפתח בראש הניגון)",
    stopwatch_disable: "הפסקת ההנפשה — מסיר את כל פריימי המפתח (שומר את הערך בראש הניגון; אפשר לבטל)",
    stopwatch_offscreen: "הזיזו את ראש הניגון מעל הקליפ כדי להוסיף פריים מפתח",
    // The stopwatch's accessible name. A merged axis row puts two of them
    // side by side with no caption, so the name has to carry the param.
    stopwatch_param: "{{param}} — {{action}}",
    nav_prev: "פריים מפתח קודם",
    nav_set: "הוספה או הסרה של פריים מפתח בראש הניגון",
    nav_next: "פריים מפתח הבא",
    interp_hold: "החזקה",
    interp_linear: "ליניארי",
    interp_ease_in: "כניסה רכה",
    interp_ease_out: "יציאה רכה",
    interp_ease: "ריכוך",
    interp_ease_in_out: "כניסה ויציאה רכות",
    // Preset gallery labels — one per canonical-table id (keyframe.interp_<id>,
    // see src/shared/easing.ts), family style matching "Ease In/Out/In-Out".
    interp_ease_in_sine: "Sine כניסה",
    interp_ease_out_sine: "Sine יציאה",
    interp_ease_in_out_sine: "Sine כניסה-יציאה",
    interp_ease_in_quad: "Quad כניסה",
    interp_ease_out_quad: "Quad יציאה",
    interp_ease_in_out_quad: "Quad כניסה-יציאה",
    interp_ease_in_cubic: "Cubic כניסה",
    interp_ease_out_cubic: "Cubic יציאה",
    interp_ease_in_out_cubic: "Cubic כניסה-יציאה",
    interp_ease_in_quart: "Quart כניסה",
    interp_ease_out_quart: "Quart יציאה",
    interp_ease_in_out_quart: "Quart כניסה-יציאה",
    interp_ease_in_quint: "Quint כניסה",
    interp_ease_out_quint: "Quint יציאה",
    interp_ease_in_out_quint: "Quint כניסה-יציאה",
    interp_ease_in_expo: "Expo כניסה",
    interp_ease_out_expo: "Expo יציאה",
    interp_ease_in_out_expo: "Expo כניסה-יציאה",
    interp_ease_in_circ: "Circ כניסה",
    interp_ease_out_circ: "Circ יציאה",
    interp_ease_in_out_circ: "Circ כניסה-יציאה",
    interp_ease_in_back: "Back כניסה",
    interp_ease_out_back: "Back יציאה",
    interp_ease_in_out_back: "Back כניסה-יציאה",
    interp_ease_in_elastic: "אלסטי כניסה",
    interp_ease_out_elastic: "אלסטי יציאה",
    interp_ease_in_out_elastic: "אלסטי כניסה-יציאה",
    interp_ease_in_bounce: "קפיצה כניסה",
    interp_ease_out_bounce: "קפיצה יציאה",
    interp_ease_in_out_bounce: "קפיצה כניסה-יציאה",
    elastic_amplitude: "משרעת",
    elastic_period: "מחזור",
    procedural_badge: "פרוצדורלי",
    smooth: "חלק",
    easing_library: "ספריית תנועה…",
    // Tangent-handle context menu: the key's continuity.
    continuity_smooth: "חלק",
    continuity_broken: "שבור",
    // Extrapolation submenus on a track's first / last key; the five modes
    // (keyframe.extrapolate_<id>, see renderer/keyframe/curve.ts).
    extrapolate_before: "המשך לפני",
    extrapolate_after: "המשך אחרי",
    extrapolate_hold: "החזקה",
    extrapolate_loop: "לולאה",
    extrapolate_ping_pong: "הלוך ושוב",
    extrapolate_offset: "היסט",
    extrapolate_continue: "המשך",
    // Gallery row labels — one per canonical-table family (keyframe.family_<x>,
    // derived from the preset id's last segment; "classic" heads the table).
    family_classic: "בסיסי",
    family_sine: "Sine",
    family_quad: "Quad",
    family_cubic: "Cubic",
    family_quart: "Quart",
    family_quint: "Quint",
    family_expo: "Expo",
    family_circ: "Circ",
    family_back: "Back",
    family_elastic: "אלסטי",
    family_bounce: "קפיצה",
  },
  startup: {
    subtitle: "בחרו פרויקט לפתוח, או צרו חדש.",
    new_project: "פרויקט חדש",
    open_project: "פתיחת פרויקט…",
    unpacking: "פורס את {{file}}",
    opening: "פותח…",
    opening_project: "פותח פרויקט…",
    recent_loading: "טוען…",
    recent_empty: "אין עדיין פרויקטים אחרונים.",
    recent_remove_hint: "הסרה מהרשימה",
    recent_open_failed: "לא ניתן לפתוח את הפרויקט: {{detail}}",
    recents_load_failed: "לא ניתן לטעון את רשימת הפרויקטים האחרונים: {{detail}}",
    not_project_folder:
      "זה לא פרויקט Blink Editor: בתיקייה אין project.wcpr. בחרו אחר, או צרו פרויקט חדש.",
    project_folder_missing:
      "תיקיית הפרויקט כבר לא קיימת — ייתכן שהועברה, שונה שמה או נמחקה. היא הוסרה מרשימת האחרונים.",
    // States the mismatch and stops. "Update WeftCut" is a guess that happens to
    // be wrong for the file this fires on most often — a project left behind by
    // a different build of this same repo.
    project_schema_too_new:
      "הפרויקט נכתב בגרסה אחרת של Blink Editor (פורמט v{{found}}); הגרסה הזו קוראת v{{supported}}.",
    project_schema_unreadable:
      "קובץ הפרויקט לא מציין גרסת פורמט מוכרת, ולכן אי אפשר לפתוח אותו.",
    project_file_unreadable:
      "לא ניתן לקרוא את קובץ הפרויקט: {{detail}}",
    project_invalid:
      "תוכן הפרויקט לא עבר בדיקת תקינות — ייתכן שהקובץ פגום או נערך ידנית.",
    time_just_now: "הרגע",
    time_minutes_ago_one: "לפני דקה {{count}}",
    time_minutes_ago_other: "לפני {{count}} דקות",
    time_hours_ago_one: "לפני שעה {{count}}",
    time_hours_ago_other: "לפני {{count}} שעות",
    time_days_ago_one: "לפני יום {{count}}",
    time_days_ago_other: "לפני {{count}} ימים",
  },
  // Canvas vocabulary shared by the New Project dialog and Settings > Canvas.
  // Both surfaces author the same two values off the same lists
  // (`startup/canvasPresets.ts`), so the wording lives in one place too.
  canvas: {
    // Parenthetical after a rate — what a newcomer needs in order to pick 25
    // over 30, at the one moment the choice is still freely reversible.
    fps_note: {
      film: "קולנוע",
      pal: "PAL",
      ntsc: "NTSC",
      ntsc_film: "NTSC קולנוע",
    },
    size_range: "הרוחב והגובה חייבים להיות בין {{min}} ל-{{max}}.",
    size_odd: "הרוחב והגובה חייבים להיות מספרים זוגיים שלמים.",
    size_too_many_pixels: "שטח הקנבס הכולל לא יכול לעבור 8K (\u20667680 × 4320\u2069).",
  },
  new_project: {
    title: "פרויקט חדש",
    name: "שם הפרויקט",
    name_placeholder: "למשל: פרסומת לקפה",
    parent_folder: "שמירה בתוך",
    parent_folder_placeholder: "בחרו תיקיית אב…",
    choose_folder: "בחירה…",
    pick_parent_title: "בחרו תיקיית אב לפרויקט החדש",
    validation_empty: "חובה להזין שם לפרויקט.",
    validation_whitespace: "שם הפרויקט לא יכול להתחיל או להסתיים ברווח.",
    validation_invalid_chars:
      "שם הפרויקט לא יכול לכלול: \\ / : * ? \" < > |",
    validation_trailing_dot: "שם הפרויקט לא יכול להסתיים בנקודה.",
    validation_reserved: "השם שמור למערכת ההפעלה — בחרו אחר.",
    resolution: "רזולוציה",
    resolution_custom: "מותאם אישית",
    custom_size: "גודל מותאם",
    width: "רוחב",
    height: "גובה",
    frame_rate: "קצב פריימים",
    create: "יצירה",
    creating: "יוצר…",
    cancel: "ביטול",
    folder_exists:
      "כבר יש שם תיקייה בשם הזה. בחרו שם אחר או מיקום אחר.",
    invalid_preset: "גודל הקנבס או קצב הפריימים לא תקין — בחרו אחר.",
    in_install_folder:
      "המיקום נמצא בתוך תיקיית ההתקנה של Blink Editor ‏({{folder}}), שנמחקת בכל עדכון והסרה. בחרו מיקום מחוץ לה.",
    create_failed: "לא ניתן ליצור את הפרויקט: {{detail}}",
    collects_hint: "מדיה, מוטיבים וגופנים שבשימוש מועתקים לתיקייה הזו, כך שהפרויקט נפתח בכל מקום שתעבירו אותו.",
  },
  project: {
    canvas: "\u2066{{width}}×{{height}}\u2069 · {{fps}}",
    fps_simple: "{{fps}}fps",
    fps_rational: "{{fps}}fps",
    duration: "{{value}}",
  },
  menu: {
    file: "קובץ",
    edit: "עריכה",
    insert: "הוספה",
    view: "תצוגה",
    help: "עזרה",
  },
  dev: {
    menu: "מפתח",
    performance_monitor: "ניטור ביצועים",
    motif_cold_start: "הפעלה קרה של מוטיבים",
  },
  updates: {
    title: "בדיקת עדכונים",
    available_manual: "גרסה {{version}} זמינה. היא תרד רק כשתבחרו \"הורדה והתקנה\", ואז תישמר העבודה ותתבצע הפעלה מחדש.",
    download_install: "הורדה והתקנה",
    downloading_action: "מוריד…",
    'download-failed': "לא ניתן להוריד את העדכון. התוכנה לא הופעלה מחדש. בדקו את החיבור והמקום בדיסק ונסו שוב.",
    available: "גרסה חדשה זמינה",
    version: "{{version}} ירדה ומוכנה.",
    restart: "עדכון והפעלה מחדש",
    later: "מאוחר יותר",
    restarting: "שומר ומפעיל מחדש…",
    ready_auto: "בחרו \"מאוחר יותר\" כדי להמשיך לעבוד. העדכון יותקן כשתסגרו את התוכנה, בלי לפתוח אותה שוב.",
    ready_manual: "בחרו \"מאוחר יותר\" כדי להמשיך לעבוד. אפשר לחזור לעדכון מתפריט העזרה, מסמל העדכון במסך הפתיחה, או מהפעמון בשורת המצב של העורך.",
    'not-ready': "העדכון עוד לא מוכן. המתינו לסיום ההורדה.",
    'save-failed': "לא ניתן לשמור את מצב העבודה. התוכנה לא הופעלה מחדש. בדקו מקום בדיסק והרשאות ונסו שוב.",
    disabled: "עדכונים אוטומטיים לא זמינים בגרסה הזו. הורידו גרסאות מדף הפרויקט.",
    idle: "מוכן לבדוק עדכונים.",
    checking: "בודק עדכונים…",
    current: "הגרסה עדכנית.",
    downloading: "מוריד {{version}}… {{percent}}%",
    error: "לא ניתן לבדוק או להוריד את העדכון. נסו שוב, או הורידו מדף הגרסאות.",
    error_location: "Blink Editor לא יכולה להתעדכן במיקום הנוכחי. העבירו לתיקיית Applications ופתחו משם, או הורידו {{version}} מדף הגרסאות.",
    releases: "צפייה בגרסאות",
    skip: "דילוג על הגרסה הזו",
    indicator_available: "{{version}} זמינה",
    indicator_ready: "{{version}} מוכנה להתקנה",
    indicator_error: "לא ניתן להוריד את {{version}}",
  },
  diagnostics: {
    title: "דיווח על תקלה",
    unclean_exit_title: "Blink Editor לא נסגרה כרגיל בפעם הקודמת",
    unclean_exit_body: "Blink Editor זיהתה שההפעלה הקודמת לא נסגרה כרגיל. אם לא סגרתם בעצמכם, דווחו על כך.",
    process_failure_title: "תהליך של Blink Editor קרס בפעם הקודמת",
    process_failure_body: "Blink Editor זיהתה שתהליך קרס או נכשל בהפעלה הקודמת. דיווח עוזר לתקן.",
    description: "ייצאו קובץ ZIP לאבחון, בדקו את תוכנו וצרפו לדיווח ב-GitHub. פתיחת GitHub מכינה טיוטה; אתם מחליטים מתי לשלוח.",
    privacy: "כולל גרסאות תוכנה ומערכת, מידע על מעבד / זיכרון / GPU, דגימות משאבים אחרונות ויומנים מצונזרים. לא כולל קובצי פרויקט או מדיה. טקסט שגיאה עדיין עשוי לכלול מידע פרטי. דיווחים ב-GitHub הם ציבוריים; שום דבר לא עולה אוטומטית.",
    export: "ייצוא חבילת אבחון…",
    github: "פתיחת דיווח ב-GitHub",
    reveal: "הצגת הקובץ שיוצא",
    later: "לא עכשיו",
    saved: "נשמר ב-{{path}}. בדקו את ה-ZIP וגררו אותו לדיווח ב-GitHub.",
    unavailable: "אחסון האבחון לא זמין. עדיין אפשר לדווח על התקלה ב-GitHub.",
    error: "לא ניתן להשלים את הפעולה. נסו שוב.",
  },
  help: {
    keyboard_shortcuts: "קיצורי מקלדת…",
    check_updates: "בדיקת עדכונים…",
    report_issue: "דיווח על תקלה…",
    whats_new: "מה חדש…",
    release_notes_title: "מה חדש ב-Blink Editor {{version}}",
    release_notes_history: "מה חדש ב-Blink Editor",
    release_notes_latest: "האחרונה",
    release_notes_advice: "כדאי לדעת",
    release_notes_versions_included: "{{count}} גרסאות כלולות",
    release_notes_notice_badge: "הערה",
    release_notes_close: "הבנתי",
    release_notes_full: "הערות הגרסה המלאות",
    release_notes_language: "ההערות האלה באנגלית.",
    about: "אודות Blink Editor",
    version: "גרסה {{version}}",
    author_name: "UncleChair",
    author_role: "בימוי וקוד:",
    author_github: "GitHub",
    license_mit: "Blink Editor בנוי על WeftCut, ברישיון <mit>MIT</mit>.",
    third_party:
      "לרכיבי צד שלישי רישיונות משלהם: <notices>THIRD-PARTY-NOTICES.md</notices>.",
    copy_version: "העתקת פרטי הגרסה",
    copied: "הועתק",
    support_project: "תמיכה ב-GitHub",
  },
  view: {
    display_mode_heading: "תצוגת ערוצים",
    panels_heading: "חלוניות",
    display_ab_roll: "A/B Roll",
    display_all_tracks: "כל הערוצים",
    follow_playhead: "גלילה אוטומטית של ציר הזמן",
    timeline_markers: "סמנים בציר הזמן",
    safe_area_guides: "קווי אזור בטוח",
    grid: "רשת",
    tacks_shown: "הערות נעץ",
    changes_shown: "שינויים",
    close_active_panel: "סגירת החלונית הפעילה",
    reset_workspace: "איפוס סביבת העבודה",
    workspaces_heading: "סביבות עבודה",
    workspace_editing: "פריסת ברירת מחדל",
    save_workspace: "שמירת סביבת עבודה",
    save_workspace_as: "שמירה כסביבת עבודה חדשה…",
    rename_workspace: "שינוי שם סביבת העבודה…",
    delete_workspace: "מחיקת סביבת העבודה",
    enter_agent_mode: "כניסה למצב סוכן",
  },
  quick_actions: {
    hand_tool_hint:
      "כלי היד: גרירה להזזת התצוגה המוגדלת. כפתור העכבר האמצעי מזיז בכל כלי, והגלגלת או צביטה בלוח המגע מקרבים. Escape חוזר לבחירה.",
    tools: "כלים",
    toggles: "מתגים",
    edit: "עריכה",
    range: "כניסה/יציאה",
    markers: "סמנים",
    resolution: "רזולוציית ניגון",
    // The cycling button's three tooltips: current rung, then the rung a click
    // moves to. Both halves are load-bearing here in a way they are not for the
    // two-state toggles below — that button's glyph and pressed border already
    // say which of two states it is in, whereas three rungs mean the successor
    // is genuinely unguessable without being told.
    resolution_full_hint: "רזולוציית ניגון: מלאה. לחצו ל-1/2.",
    resolution_half_hint: "רזולוציית ניגון: 1/2. לחצו ל-1/4.",
    resolution_quarter_hint: "רזולוציית ניגון: 1/4. לחצו למלאה.",
    // Shown on the disabled Clear button — says why it's disabled rather than
    // repeating the label the user can't act on.
    clear_range_empty: "לא סומנו נקודות כניסה/יציאה",
    // The Text tool's two tooltips. Armed or armable, the hint teaches the
    // gesture the icon alone cannot; disabled (an empty project has no canvas
    // to click), it names the remedy — `clear_range_empty`'s rule.
    text_tool_hint: "כלי הטקסט: לחצו על התצוגה להוספת טקסט, לחצו על טקסט לעריכה",
    text_tool_needs_layer: "הוסיפו קליפ קודם, או הוסיפו טקסט מתפריט ההוספה",
    // The marker toggle's two-state hint: current state, then what a click does.
    // Both halves matter — the pressed border says WHICH state, not what
    // pressing again would get you.
    markers_shown_hint: "סמני ציר הזמן מוצגים. לחצו להסתרה.",
    markers_hidden_hint: "סמני ציר הזמן מוסתרים. לחצו להצגה.",
    // Same two-state shape for the three toggles that joined the section: the
    // pressed border says which state, the hint says what a click does.
    snap_on_hint: "הצמדת קליפים פעילה. לחצו לביטול.",
    snap_off_hint: "הצמדת קליפים כבויה. לחצו להפעלה.",
    canvas_snap_on_hint: "הצמדה בקנבס פעילה. לחצו לביטול.",
    canvas_snap_off_hint: "הצמדה בקנבס כבויה. לחצו להפעלה.",
    grid_on_hint: "הרשת פעילה. לחצו לכיבוי.",
    grid_off_hint: "הרשת כבויה. לחצו להפעלה.",
    tacks_shown_hint: "הערות הנעץ מוצגות. לחצו להסתרה.",
    tacks_hidden_hint: "הערות הנעץ מוסתרות. לחצו להצגה.",
    changes_shown_hint: "מוצגים כל השינויים שלא נבדקו. לחצו להסתרה.",
    changes_hidden_hint: "שינויים שלא נבדקו מוסתרים. לחצו להצגה.",
    follow_on_hint: "גלילה אוטומטית פעילה. לחצו לביטול.",
    follow_off_hint: "גלילה אוטומטית כבויה. לחצו להפעלה.",
    safe_area_on_hint: "קווי אזור בטוח מוצגים. לחצו להסתרה.",
    safe_area_off_hint: "קווי אזור בטוח מוסתרים. לחצו להצגה.",
    link_override_on_hint: "הקישורים כבויים — עריכות פועלות על קליפ בודד. לחצו להחזרת הקישורים.",
    link_override_off_hint: "הקישורים פעילים. לחצו כדי לערוך קליפ בודד בלי להחזיק Alt.",
    // Disabled-button reasons, the `clear_range_empty` rule: name the
    // precondition rather than restate a label that can't be acted on.
    link_selected: "קישור הקליפים שנבחרו",
    unlink_selected: "ביטול קישור הקליפים שנבחרו",
    link_needs_two: "בחרו שני קליפים לא מקושרים או יותר כדי לקשר",
    link_mixed_selection: "בחרו קליפים שכולם לא מקושרים, או כולם באותו קישור",
    // Group / Ungroup, same rule: a greyed button names the precondition. The
    // three not-plain reasons are separate strings because each names a
    // different field to reset (`timeline/groupEligibility.ts`).
    group_selected: "קיבוץ הקליפים שנבחרו",
    group_needs_selection: "בחרו קליפ אחד או יותר כדי לקבץ",
    group_locked: "בטלו את נעילת הקליפים שנבחרו כדי לקבץ",
    ungroup_selected: "פירוק הקבוצה — החזרת הקליפים",
    ungroup_needs_one_group: "בחרו קליפ קבוצה אחד בדיוק כדי לפרק",
    ungroup_locked: "בטלו את נעילת הקבוצה כדי לפרק",
    ungroup_not_plain_transform:
      "אפסו קודם את ההזזה/הגודל של הקבוצה — פירוק לא יכול להעביר אותם לקליפים",
    ungroup_not_plain_opacity:
      "אפסו קודם את אטימות הקבוצה ל-1 — פירוק לא יכול להעביר אותה לקליפים",
    ungroup_not_plain_time_map: "אפסו את מהירות הקבוצה ל-1× לפני הפירוק.",
    ungroup_not_plain_effects:
      "הסירו קודם את אפקטי הקבוצה — פירוק לא יכול להעביר אותם לקליפים",
    // Ripple delete. Only TWO reasons live here: the rest of them are refusals
    // the planner returns, and their sentences are the curated refusal copy
    // under `errors.ripple_*` — the same line the status bar shows when the
    // actor refuses for real, so there is no second wording to keep in step
    // (`timeline/rippleEligibility.ts`).
    ripple_needs_selection:
      "בחרו קליפים להסרה וסגירת הרווח, או לחצו על רווח כדי לסגור אותו",
    // Not a refusal but the precedence rule showing through: the key is about to
    // do the keyframe delete, so the row says so rather than pretending the
    // ripple is merely unavailable.
    ripple_keyframes:
      "נבחרו פריימי מפתח — המקש מוחק אותם. בטלו את בחירתם כדי למחוק קליפים עם סגירת רווח",
    // Add to Group. Only the clip's context menu shows these, but they are the
    // same kind of sentence as the two above and drift if kept apart. Its shape
    // failures stay separate rather than collapsing the way Ungroup's do: the
    // destination and the members are two different things to go and select.
    add_to_group_needs_selection:
      "בחרו את הקליפים להוספה ואת קליפ הקבוצה",
    add_to_group_needs_one_group: "בחרו קליפ קבוצה אחד בדיוק להוספה אליו",
    add_to_group_needs_member:
      "בחרו גם את הקליפים להוספה וגם את הקבוצה",
    add_to_group_locked: "בטלו את נעילת הקליפים שאתם מוסיפים לקבוצה",
    add_to_group_retimed: "אפסו את מהירות קבוצת היעד ל-1× לפני שינוי התוכן שלה.",
    add_to_group_starts_before_group:
      "הקליפ מתחיל לפני הקבוצה — הזיזו אותו מאוחר יותר קודם",
    // Move to…. The first three explain the greyed submenu TRIGGER — what to
    // go and fix about the selection — and the rest explain one greyed
    // destination row, where the answer is to pick a different one. A
    // destination row names itself, so none of these names one (CONTEXT.md's
    // Composition entry says why the word stays out of UI copy).
    move_to_composition_needs_selection: "בחרו את הקליפים להזזה",
    move_to_composition_locked: "בטלו את נעילת הקליפים שאתם מזיזים",
    move_to_composition_no_destination:
      "אין מקום אחר שהקליפים האלה יכולים לעבור אליו",
    move_to_composition_already_there: "הקליפים כבר כאן",
    move_to_composition_cycle:
      "קבוצה שנבחרה כבר מכילה אותה — הקבוצה לא יכולה להיות גם בתוכה",
    move_to_composition_offscreen:
      "לא מוצג בראש הניגון — הקליפים ינחתו בתחילתו",
    // Transcribe. The clip menu is the only surface that shows these, but
    // they are the same kind of sentence as the ones above and drift if kept
    // apart. Each names one thing to go and do — which is why the wrong-kind
    // and speed cases stay separate: "pick a clip with sound" and "split a
    // speed-1 segment off" are different work.
    auto_caption_needs_selection: "בחרו קליפ וידאו או שמע לתמלול",
    auto_caption_needs_audio_kind:
      "לקליפ הזה אין שמע — בחרו קליפ וידאו או שמע",
    auto_caption_speed_not_one:
      "מהירות הקליפ שונתה — פצלו קודם קטע במהירות רגילה, אחרת המילים יגיעו למקום הלא נכון",
    auto_caption_transcribing: "תמלול כבר רץ",
    // Detect pauses. Mostly the transcribe gate, said in the verb the row
    // uses: the place to go is the same, but "to transcribe" and "to measure"
    // are not the same errand.
    //
    // `needs_selection` asks for an AUDIO clip where transcription asks for
    // either kind, and that is not a slip: a picture clip is measurable only
    // through the audio it is linked to, so naming the audio is the shortest
    // route to a selection that works.
    detect_pauses_needs_selection: "בחרו קליפ שמע למדידה",
    detect_pauses_needs_audio_kind:
      "לקליפ הזה אין שמע — בחרו קליפ וידאו או שמע",
    detect_pauses_speed_not_one:
      "מהירות הקליפ שונתה — פצלו קודם קטע במהירות רגילה, אחרת ההפסקות יגיעו למקום הלא נכון",
    // The one reason that belongs to pauses alone: the clip's own file may
    // carry a track, but what plays is the linked Audio layer, and this clip
    // has none (spec Decision 1).
    detect_pauses_plays_no_sound: "הקליפ לא משמיע צליל",
    // Describe content. Its own three sentences again, and the kind case is the
    // one that genuinely differs from the two blocks above: a description reads
    // frames, so sound is not what makes a clip eligible here.
    describe_needs_selection: "בחרו קליפ וידאו לתיאור",
    describe_needs_video_kind:
      "תיאור קורא פריימים — בחרו קליפ וידאו",
    describe_speed_not_one:
      "מהירות הקליפ שונתה — פצלו קודם קטע במהירות רגילה, אחרת התיאורים יגיעו למקום הלא נכון",
    describe_already_running:
      "תיאור כבר רץ — המתינו לסיומו",
  },
  dock_workspace: {
    drop: {
      left: "יוצב משמאל",
      right: "יוצב מימין",
      top: "יוצב למעלה",
      bottom: "יוצב למטה",
      center: "יתווסף כלשונית בחלון הזה",
    },
    editing_label: "סביבת עריכה",
    empty_label: "סביבת עבודה ריקה",
    all_closed: "כל החלוניות סגורות.",
    open_panel: "פתיחת חלונית",
    reset: "איפוס סביבת העבודה",
    close_panel: "סגירת חלונית",
    move_panel: "גרירה להזזת {{title}}",
    // Over a Panel that an export in progress has locked.
    locked_during_export: "נעול בזמן שהייצוא רץ.",
    scroll_tabs: {
      start: "הצגת לשוניות קודמות",
      end: "הצגת לשוניות נוספות",
    },
    // A timeline Panel's own tab: it names the composition it shows, and its
    // tooltip prints the route the Panel was opened along.
    timeline_tab: {
      // The first step of that route. The root composition is never named in
      // the UI — it IS the timeline — so a path starts at the project, and this
      // stands in for a project saved under no name yet.
      project: "פרויקט",
      // Offered only where a Group is placed more than once: two placements are
      // two different answers to "where on the film's clock does this sit", and
      // the tab has to say which one it reads its times against.
      switch_anchor: "החלפת מופע",
      switch_anchor_hint: "בחרו את מופע ההצבה שציר הזמן של הקבוצה מתייחס אליו",
      anchor_entry: "{{path}} · {{time}}",
    },
    filters_soon: "פילטרים יגיעו בהמשך.",
    panels: {
      filters: "פילטרים",
      chat: "צ'אט עם Claude",
      text: "טקסט",
      media: "מדיה",
      transitions: "מעברים",
      preview: "תצוגה מקדימה",
      timeline: "ציר זמן",
      "quick-actions": "פעולות מהירות",
      attribute: "פרטים",
      caption: "כתוביות",
      marker: "סמנים",
      "role-mixer": "שמע",
      effect: "אפקטים",
      playhead: "ראש ניגון",
      agent: "סוכן",
      history: "היסטוריה",
      // Plural, because the Panel is a list of them and the tab names what it
      // holds. Never "Scene detection" — the detector's name is not what a
      // reviewer is looking at.
      shots: "שוטים",
    },
    position: {
      left: "שמאל",
      right: "ימין",
      top: "למעלה",
      bottom: "למטה",
      center: "מרכז",
    },
    announce: {
      opened: "{{title}} נפתחה",
      closed: "{{title}} נסגרה",
      maximized: "{{title}} הוגדלה",
      restored: "{{title}} שוחזרה",
      pick_target:
        "מזיז את {{source}}. יעד {{target}}, {{current}} מתוך {{total}}. Enter לבחירה.",
      pick_edge:
        "עיגון ב{{position}} של {{target}}. חצים לשינוי המיקום, Enter לאישור.",
      committed: "{{source}} הועברה ל{{position}} של {{target}}.",
      cancelled: "הזזת החלונית בוטלה.",
      not_allowed: "אי אפשר להזיז את החלונית כך.",
    },
  },
  workspace_name: {
    save_as_title: "שמירה כסביבת עבודה חדשה",
    rename_title: "שינוי שם סביבת העבודה",
    name_label: "שם סביבת העבודה",
    placeholder: "למשל: תיקון צבע",
    confirm: "שמירה",
    cancel: "ביטול",
  },
  marker_rename: {
    title: "שינוי שם סמן",
    label: "תווית הסמן",
    placeholder: "למשל: לקצר את ההפסקה הזו",
    confirm: "שינוי שם",
    cancel: "ביטול",
  },
  marker_panel: {
    // A section heading, and the whole disclosure control: the composition's
    // name plus how many markers it holds. A composition with none still gets
    // one — "nothing is marked here" is an answer, and a missing heading is not.
    section_heading: "{{name}} ({{count}})",
    // The section for markers whose clip no longer shows the frame they name.
    // CONTEXT.md's pinned word.
    hibernating: "רדום",
    // Row fields. There is deliberately no time field: a marker's time is
    // spatial and belongs to the lane's drag (docs/features.md#markers) — on an
    // anchored marker the next reconcile would overwrite anything typed here.
    label_field: "תווית הסמן",
    note_field: "הערת הסמן",
    color_field: "צבע הסמן",
    // A marker that follows a clip, as against a free one. CONTEXT.md's pinned
    // word — never "clip marker", which would name a second entity.
    anchored: "מעוגן",
    go_to: "מעבר ל-{{timecode}}",
    // A hibernating row seeks nowhere: the frame it names is on no timeline
    // right now, so the only honest destination is the clip it is tied to.
    reveal_clip: "בחומר הגלם ב-{{timecode}} — הצגת הקליפ המעגן",
    // The one exit from hibernation. CONTEXT.md's pinned word.
    detach: "ניתוק",
    // The row's delete. Same words as the lane's context menu row
    // (`timeline.delete_marker`) and deliberately its own key: the Panel names
    // its own affordances, as `detach` above already does.
    delete: "מחיקת סמן",
  },
  shots_panel: {
    // State (a): no subject. It names the kind rather than saying "nothing
    // selected", because an Audio or Text clip IS selected and still has no
    // shots to review.
    needs_video_clip: "בחרו קליפ וידאו כדי לבדוק את חיתוכי השוטים.",
    // Between the two states, while the probe stats the sidecar. A distinct
    // sentence, because "not analyzed" would be a claim the probe has not made
    // yet — and it flickers past in a frame on a hit.
    checking: "בודק אם יש ניתוח שוטים…",
    not_analyzed: "\"{{clip}}\" עוד לא נותח לחיתוכי שוטים.",
    // No percentage exists to report: the ffmpeg pass emits metadata lines, not
    // progress. A running label and a disabled button are the whole affordance.
    analyzing: "מנתח את \"{{clip}}\" — מפענח את כל הקובץ פעם אחת.",
    analyze: "ניתוח",
    analyze_running: "מנתח…",
    // A scanned source whose window holds no boundary above the threshold. An
    // answer, not a failure.
    no_shots: "אין חיתוכי שוטים בטווח הקליפ.",
    // The strip's axis, named by what it MEASURES. The wire field is called
    // `sensitivity` and reaches no label: a higher value yields FEWER cuts, so
    // the word reads backwards — the control's meaning is the line's position.
    axis_frame_change: "שינוי פריים",
    threshold_line: "סף חיתוך שוט",
    threshold_value: "שינוי פריים {{value}}",
    // The floor scan emitted nothing inside this clip's range, so there is no
    // signal for a line to cross.
    no_candidates:
      "אין מועמדים לחיתוך בטווח — אין מה למיין לפי סף.",
    // Output granularity, not accuracy: boundaries closer together than this
    // are dropped. In milliseconds because the source's own frame rate is not
    // known here.
    min_shot_length: "אורך שוט מזערי",
    milliseconds: "ms",
    go_to: "מעבר ל-{{timecode}}",
    cover_frame: "פריים פתיחה של שוט {{index}}",
    // The pair either side of a candidate boundary — the one look that answers
    // "is this a real cut".
    frame_before: "הפריים לפני החיתוך",
    frame_after: "הפריים בחיתוך",
    score: "ביטחון המזהה בגבול הזה",
    // Checked = this boundary stands. Clearing it merges the shot into the one
    // before it; the cleared boundary stays on that row so it can be restored.
    accept_candidate: "חיתוך בתחילת שוט {{index}}",
    restore_candidate: "שחזור החיתוך ב-{{timecode}}",
    // The toggle's hover text says the ACTION, as the seam glyph does — the
    // label above names the option, which is not the same thing.
    merge_candidate_hint: "ביטול החיתוך ואיחוד עם השוט הקודם",
    restore_candidate_hint: "פיצול כאן",
    // Checked = keep. Every row starts kept, so a plain apply is "split here"
    // and discarding is opted into row by row.
    keep_shot: "להשאיר שוט {{index}}",
    // Absent and not zero: a span nothing has sampled has no brightness, and
    // "0.00" would report a black frame.
    stats_absent: "לא נמדד",
    // On-demand measurement of shots without statistics.
    measure: "מדידת שוטים",
    measure_running: "מודד…",
    measure_hint: "מדידת בהירות, תנועה וחדות של שוטים",
    // Disabled-button reasons, `apply_no_cuts`' rule: name the precondition
    // rather than repeat a label that cannot be acted on.
    measure_all_measured: "כל השוטים ברשימה כבר נמדדו",
    measure_busy: "החלה כבר רצה",
    brightness: "בהירות ממוצעת",
    motion: "תנועה בין פריימים שנדגמו",
    sharpness: "מדד פוקוס (שונות הלפלסיאן)",
    brightness_value: "B {{value}}",
    motion_value: "M {{value}}",
    sharpness_value: "S {{value}}",
    flag_black: "שחור",
    flag_freeze: "קפוא",
    flag_fade: "דהייה",
    // The three verbs over the reviewed list. Named for what they do to the
    // clip, not for the wire's mode: "Split at cuts" says where, and the
    // discarding one says both halves of what it is about to do.
    apply_split: "פיצול בחיתוכים",
    apply_mark: "סימון חיתוכים",
    apply_discard: "פיצול והשלכת הלא מסומנים",
    // Disabled-button reasons, `quick_actions.clear_range_empty`'s rule: name
    // the precondition — here the remedy — rather than repeat a label that
    // cannot be acted on. There is deliberately no sentence for an
    // all-unchecked discard: the channel refuses that one and its wording is
    // the only one, so the press goes out and the refusal lands below.
    apply_no_cuts:
      "הורידו את הסף, או שחזרו חיתוך שבוטל — הקליפ הזה הוא שוט אחד",
    apply_no_discards: "בטלו קודם את הסימון של השוטים שרוצים להשליך",
    apply_running: "החלה כבר רצה",
    apply_measuring: "השוטים עדיין נמדדים",
    // The description column's empty state. A shot without a description is the
    // ordinary case — the phrase says which state it is in, where a blank cell
    // would read as a load that never finished.
    not_described: "לא תואר",
    clip_content: "תוכן הקליפ",
    // The clip-content section's one disclosure under its lead paragraph (the
    // summary, or a run's first few segments): every segment with its
    // timecode, closed by default.
    clip_details: "פרטים ({{count}} קטעים)",
    // The one legitimate transient, and only where the cell has nothing else to
    // show: a run whose window overlaps this row is on its way.
    describing: "מתאר…",
    // The per-row press. Named for the unit it acts on, because the clip-wide
    // gesture has the same verb in the Edit menu and the two must not read as
    // the same button.
    describe_shot: "תיאור שוט",
    // A row that already has prose. "Again" and not "Re-describe": the row is
    // not being corrected, it is being asked a second time, which is a normal
    // thing to want from a model.
    describe_shot_again: "תיאור מחדש",
    describe_shot_hint: "תיאור השוט בעזרת מודל ראייה",
    // What the status-log rows call one shot's run. Interpolated into
    // `log.describe_started` / `log.describe_done` in place of a clip name, so
    // a sweep's rows say which shot each one was.
    describe_shot_subject: "{{clip}} · שוט {{index}}",
    // The sweep. The count is in the label because the cost is linear in it —
    // hiding the N would hide the whole decision. Pluralized like
    // `project.tracks`, since it is read at 1 as often as at 30.
    describe_all_one: "תיאור שוט {{count}}",
    describe_all_other: "תיאור {{count}} שוטים",
    describe_all_hint: "תיאור שוטים בכמות בעזרת מודל ראייה",
    // While it runs the button IS the stop. `done` counts finished runs, so it
    // reads 0/7 while the first one is going.
    describe_all_running: "עצירה ({{done}}/{{total}})",
    describe_all_stop_hint:
      "עצירה אחרי השוט שמתואר כרגע — אי אפשר לבטל הרצת מודל שכבר התחילה, והטקסט שלה נשמר.",
    // Disabled-button reasons, `measure_all_measured`'s rule: name the
    // precondition rather than repeat a label that cannot be acted on.
    describe_all_described: "לכל השוטים ברשימה כבר יש תיאור",
    describe_running: "תיאור כבר רץ",
    describe_sweep_running: "תיאור שוט-אחר-שוט כבר רץ",
  },
  actions: {
    toggle_beats: "הצגת הפעימות",
    cut_selected: "גזירת הקליפים שנבחרו",
    duplicate_selected: "שכפול הקליפים שנבחרו",
    split_all_at_playhead: "פיצול כל הערוצים בראש הניגון",
    link_selected: "קישור הקליפים שנבחרו",
    unlink_selected: "ביטול הקישור בין הקליפים",
    toggle_main_track_magnet: "מגנט הערוץ הראשי",
    toggle_hover_scrub: "הצגת התמונה שמתחת לעכבר",
    shuttle_back: "ניגון לאחור, מהר יותר בכל לחיצה",
    shuttle_stop: "עצירת הניגון",
    shuttle_forward: "ניגון קדימה, מהר יותר בכל לחיצה",
    stop_playback: "עצירה וחזרה לנקודת ההתחלה",
    toggle_loop: "ניגון בלולאה",
    toggle_clip_enabled: "כיבוי או הפעלה של הקליפים שנבחרו",
    open_speed: "מהירות הקליפ",
    extract_audio: "חילוץ השמע לקליפ נפרד",
    mirror: "היפוך מראה",
    rotate: "סיבוב 90°",
    freeze: "הקפאת התמונה בראש הניגון",
    reverse: "ניגון הקליפ לאחור, או שוב קדימה",
    select_before_playhead: "בחירת כל מה שלפני ראש הניגון",
    select_after_playhead: "בחירת כל מה שאחרי ראש הניגון",
    toggle_keyframe_rows: "הצגת הקייפריימים של הערוץ",
    seek_prev_keyframe: "הקייפריים הקודם",
    seek_next_keyframe: "הקייפריים הבא",
    focus_claude: "לבקש מ-Claude",
    add_color_layer: "קליפ צבע",
    add_text_layer: "טקסט",
    select_tool: "כלי בחירה",
    toggle_blade_mode: "כלי סכין",
    select_text_tool: "כלי טקסט",
    select_hand_tool: "כלי יד",
    preview_zoom_in: "הגדלת התצוגה",
    preview_zoom_out: "הקטנת התצוגה",
    preview_zoom_fit: "התאמת התצוגה לחלון",
    move_to_new_track: "העברה לערוץ חדש",
    import_media: "ייבוא מדיה…",
    record: "הקלטה…",
    stop_recording: "עצירת הקלטה",
    export: "ייצוא…",
    save: "שמירה",
    save_as: "שמירה בשם…",
    save_and_close: "שמירה וסגירה",
    save_and_close_hint:
      "שמירת כל השינויים וחזרה לבחירת פרויקט.",
    undo: "ביטול פעולה",
    redo: "ביצוע מחדש",
    settings: "הגדרות…",
    settings_hint: "העדפות, קיצורים ומפתחות API.",
    motifs: "מוטיבים…",
    motifs_hint:
      "בחרו שכבת מוטיב (כתובית תחתונה, כרטיס כותרת, הערה ועוד) וגררו לציר הזמן.",
    open_agent_panel: "פתיחת חלונית הסוכן",
    toggle_agent_mode: "מעבר בין העורך למצב סוכן",
    create_checkpoint: "יצירת נקודת שמירה…",
    create_checkpoint_hint:
      "תנו שם למצב הנוכחי כדי לחזור אליו. רק להפעלה הזו — נקודות שמירה לא נשמרות עם הפרויקט.",
    // Not menu items — these labels show up in the Settings → Keyboard
    // panel for shortcuts that don't have a menu home (transport,
    // timeline edits).
    toggle_play: "ניגון / השהיה",
    // "clips" rather than "layers": the command is reached from the timeline,
    // where what the user sees selected is clips on tracks.
    select_all: "בחירת כל הקליפים",
    deselect_all: "ביטול הבחירה",
    delete_selected: "מחיקת הקליפ שנבחר",
    // Premiere's own English term. Kept short because it also sits on a 16 px
    // strip button's tooltip and on a context-menu row beside plain Delete,
    // where the contrast between the two labels is the whole explanation.
    ripple_delete_selected: "מחיקה וסגירת רווח",
    copy_selected: "העתקת הקליפ שנבחר",
    paste_at_playhead: "הדבקת קליפ בראש הניגון",
    split_at_playhead: "פיצול בראש הניגון",
    delete_start_to_playhead: "מחיקה מההתחלה עד ראש הניגון",
    delete_end_from_playhead: "מחיקה מראש הניגון עד הסוף",
    toggle_log: "הצגת/הסתרת יומן פעילות",
    toggle_display_mode: "מעבר בין A/B Roll לכל הערוצים",
    toggle_follow_playhead: "גלילה אוטומטית של ציר הזמן",
    toggle_markers_visible: "הצגת/הסתרת סמנים",
    toggle_safe_area_guides: "הצגת/הסתרת אזור בטוח",
    toggle_preview_grid: "הצגת/הסתרת רשת",
    toggle_preview_snap: "הצמדה בקנבס",
    toggle_tail_snap: "הצמדת קליפים",
    toggle_tacks_shown: "הצגת/הסתרת הערות נעץ",
    toggle_changes_shown: "הצגת/הסתרת שינויים",
    add_tack: "הערת נעץ חדשה…",
    // Prefixed, unlike the bare "Full" / "1/2" the Settings radio uses: these
    // labels also appear in the search palette, where a row reading just
    // "1/2" says nothing about what it would change.
    playback_resolution_full: "רזולוציית ניגון: מלאה",
    playback_resolution_half: "רזולוציית ניגון: 1/2",
    playback_resolution_quarter: "רזולוציית ניגון: 1/4",
    // The strip's one-button form. Named for what it does rather than for a
    // value, because unlike the three above it lands somewhere different every
    // time it runs — a palette row promising "1/2" that sometimes gives 1/4
    // would be worse than no row.
    playback_resolution_cycle: "החלפת רזולוציית ניגון",
    center_horizontally: "מרכוז אופקי",
    center_vertically: "מרכוז אנכי",
    apply_default_transition: "החלת מעבר ברירת מחדל (crossfade)",
    zoom_timeline_in: "התקרבות בציר הזמן",
    zoom_timeline_fit: "התאמת ציר הזמן לחלון",
    zoom_timeline_out: "התרחקות בציר הזמן",
    focus_next_panel: "מעבר לחלונית הבאה",
    focus_previous_panel: "מעבר לחלונית הקודמת",
    toggle_maximize_panel: "הגדלה / שחזור חלונית",
    group_selected: "קיבוץ הקליפים שנבחרו",
    ungroup_selected: "פירוק קבוצה",
    open_group: "פתיחת קבוצה",
    add_to_group: "הוספה לקבוצה",
    // The context menu's version, which knows the Group it was opened over. The
    // menus built once — Edit, the native bar, the search palette — keep the
    // plain label above (`menu/CommandContextItem.tsx` says why).
    add_to_group_named: "הוספה ל-\"{{name}}\"",
    // Two forms, two labels. The submenu trigger is followed by the list of
    // destinations, each of which names itself, so the trigger keeps only the
    // ellipsis; the Edit menu and the palette have no list behind them and
    // that form means "move to the root", so it names the timeline outright
    // (`shortcuts/defs.ts` says what those forms do).
    move_to_composition: "העברה לציר הזמן",
    move_to_composition_submenu: "העברה אל…",
    // The three analysis rows name their subject — "selected clip" — because
    // they sit in the Edit menu and the palette as well as on the clip itself,
    // and there a row has to say what it will act on. The context menu keeps
    // the same label: the right-click has just made the clicked clip that
    // selection, so the sentence stays true.
    //
    // "Transcribe" and not "Auto-caption": the row asks the speech engine a
    // question about the clip, and the name says which one. What lands is
    // still a caption track — the Caption panel opens on success to show it.
    // No ellipsis: nothing is asked before it runs. The language is the
    // engine's to detect, so the one field the old dialog carried was a click
    // that asked nothing (`speech/transcribeRun.ts`).
    auto_caption_selected: "תמלול הקליפ שנבחר",
    // "Detect pauses" and not "Cut pauses": nothing is removed by the row
    // itself. Measuring is the half every pause recipe shares, and what becomes
    // of the pauses is decided inside the section it opens
    // (`timeline/LayerContextMenu.tsx` carries the whole reason). Ellipsis
    // because that section comes first.
    detect_pauses_selected: "זיהוי הפסקות בקליפ שנבחר…",
    // "Content" as the head noun: what the model reads is what is IN the
    // footage, and the row's answer lands as prose on the shot rows rather than
    // as anything about the clip as an object. "Clip" still names the unit the
    // press acts on — the whole clip, where the per-row `describe_shot` button
    // acts on one shot.
    //
    // No ellipsis, like the transcribe row: sampling and focus live in
    // Settings → Video understanding now, so the press runs rather than asks.
    describe_selected: "תיאור תוכן הקליפ שנבחר",
    open_voiceover: "קריינות…",
    check_portability: "בדיקת ניידות…",
    check_portability_hint: "רשימה של מה שתיקיית הפרויקט לא מכילה.",
    // One File menu item whose label says what choosing it does: the dialog
    // on an untrusted project, an immediate stop on a trusted one.
    project_trust: "לתת אמון בפרויקט הזה…",
    untrust_project: "ביטול האמון בפרויקט",
    project_trust_hint: "החלטה אם המוטיבים של הפרויקט ירוצו במחשב הזה.",
    pack_project: "אריזת פרויקט…",
    pack_project_hint: "אורז את הפרויקט לקובץ אחד להעברה או שיתוף.",
    open_project: "פתיחת פרויקט…",
    open_project_hint: "פתיחת קובץ פרויקט, או פריסת אריזה לתיקייה חדשה ופתיחתה.",
    // Ellipsis because the row opens a surface rather than committing anything:
    // reviewing is what happens next, and the apply is a press inside the Panel.
    review_shots: "בדיקת שוטים…",
    toggle_link_selected: "קישור / ביטול קישור קליפים",
    toggle_link_override: "מעקף קישור",
    // One key, two subjects — the label names the gesture and the hint below it
    // names what each selection makes it do.
    nudge_back: "הזזה קלה אחורה",
    nudge_forward: "הזזה קלה קדימה",
    nudge_large_back: "הזזה אחורה (גדולה)",
    nudge_large_forward: "הזזה קדימה (גדולה)",
    seek_frame_back: "פריים אחד אחורה",
    seek_frame_forward: "פריים אחד קדימה",
    seek_second_back: "שנייה אחורה",
    seek_second_forward: "שנייה קדימה",
    seek_prev_edit: "לנקודת העריכה הקודמת",
    seek_next_edit: "לנקודת העריכה הבאה",
    seek_start: "להתחלה",
    seek_end: "לסוף",
    mark_in: "סימון נקודת כניסה",
    mark_out: "סימון נקודת יציאה",
    add_marker_at_playhead: "הוספת סמן בראש הניגון",
    drag_new_tack: "הערת נעץ חדשה בציר הזמן",
    // The named flags on the marker lane, NOT the in/out range two lines up:
    // "mark" and "marker" share a root in English and name two different
    // objects here, so a translation must keep them apart.
    seek_prev_marker: "לסמן הקודם",
    seek_next_marker: "לסמן הבא",
    seek_prev_changed_range: "לטווח השינוי הקודם",
    seek_next_changed_range: "לטווח השינוי הבא",
    play_changed_range: "ניגון טווח השינוי",
    toggle_confirm_changed_range: "אישור או ביטול אישור של טווח שינוי",
    clear_range: "ניקוי נקודות כניסה/יציאה",
    open_search: "חיפוש בכל דבר…",
    search: "חיפוש",
  },
  // The second line under an action in Settings → Keyboard. Only the actions
  // whose handler dispatches on which selection is armed carry one: their label
  // can name just one of the two things the key does, so the hint is where the
  // rule itself is stated.
  hints: {
    drag_new_tack:
      "לחצו, ואז לחצו על ציר הזמן כדי לנעוץ פריים אחד, או גררו כדי לנעוץ טווח. Esc מבטל.",
    nudge_back:
      "מזיז את פריימי המפתח שנבחרו פריים אחד אחורה; בלי בחירה, מסיט את צליל השמע שנבחר דגימה אחת אחורה בתוך הקליפ.",
    nudge_forward:
      "מזיז את פריימי המפתח שנבחרו פריים אחד קדימה; בלי בחירה, מסיט את צליל השמע שנבחר דגימה אחת קדימה בתוך הקליפ.",
    nudge_large_back:
      "מזיז את פריימי המפתח שנבחרו עשרה פריימים אחורה; בלי בחירה, מסיט את צליל השמע שנבחר מילישנייה אחורה בתוך הקליפ.",
    nudge_large_forward:
      "מזיז את פריימי המפתח שנבחרו עשרה פריימים קדימה; בלי בחירה, מסיט את צליל השמע שנבחר מילישנייה קדימה בתוך הקליפ.",
    delete_selected:
      "מוחק את המעבר, פריימי המפתח או הקליפים שנבחרו. רווח שנבחר נסגר במקום זאת — כל מה שאחריו זז שמאלה.",
    ripple_delete_selected:
      "פריימי מפתח ומעבר שנבחרו קודמים, כמו ב-Delete; אחרת הקליפים שנבחרו נמחקים וכל מה שאחריהם זז שמאלה. רווח שנבחר נסגר.",
    copy_selected:
      "מעתיק את פריימי המפתח אם נבחרו, אחרת את הקליפ שנבחר.",
    paste_at_playhead:
      "מדביק פריימי מפתח על הקליפים שנבחרו בראש הניגון, אחרת מדביק את הקליפ.",
  },
  // The ✕ every AppDialog draws in its own header. One key, not one per
  // feature area: the glyph dismisses the DIALOG, so the wording is the same
  // everywhere and the footer button keeps the contextual verb (Cancel /
  // Stay / Keep). Distinct from `window_controls.close`, which quits the app.
  modal: {
    close: "סגירה",
  },
  float: {
    reattach: "חזרה למקומו",
  },
  walkthrough: {
    step: "שלב {{step}} מתוך {{steps}}",
    from: "מ-{{client}}",
    back: "Back",
    next: "הבא",
    done: "סיום",
    open_panel: "פתיחת חלונית {{panel}}",
  },
  dialogs: {
    save_title: "שמירת הפרויקט בשם",
    save_as_default_name: "{{name}} עותק",
    save_as_folder_exists:
      "\"שמירה בשם\" יוצרת תיקיית פרויקט חדשה, וכבר יש שם משהו בשם הזה. בחרו שם או מיקום אחר.",
    save_as_failed: "לא ניתן לשמור את הפרויקט: {{detail}}",
    import_title: "ייבוא מדיה",
    media_filter: "קובצי מדיה",
  },
  media_pool: {
    proxy_hint: "קליפים ב-4K מתנגנים חלק יותר מפרוקסי. הייצוא עדיין משתמש במקור.",
    proxy_hint_use: "תצוגה מפרוקסי",
    empty: "עוד לא יובאה מדיה.",
    search_placeholder: "חיפוש מדיה…",
    no_matches: "אין תוצאות עבור \"{{query}}\".",
    clear_search: "ניקוי חיפוש",
    // The pool's session filter. Says "unused", not "isolated": on a Group the
    // state is a remnant, on a media item it is merely never-placed, and the
    // word that covers both is the neutral one.
    unused_filter: "הצגת מה שלא בשימוש",
    // Its own dead end, kept apart from `empty` — a pool full of used media
    // must never print "No media imported yet."
    no_unused: "כל מה שבמאגר נמצא בשימוש.",
    layout_label: "פריסה",
    layout_large: "כרטיסים גדולים (אחד בשורה)",
    layout_grid: "רשת (ממלאת כל שורה)",
    layout_list: "רשימה",
    no_duration: "—",
    importing: "מעתיק…",
    copy_pending: "ממתין להעתקה…",
    copy_failed: "ההעתקה נכשלה",
    unsupported: "המנוע לא נתמך",
    unsupported_hint: "מנוע התצוגה הנוכחי לא קורא את המדיה הזו. החליפו מנוע בהגדרות או השתמשו בפרוקסי.",
    importing_cancel_hint: "ביטול ההעתקה ושמירת ההפניה למקור",
    missing: "חסר",
    missing_hint: "קובץ המקור לא נמצא: {{path}}",
    changed: "השתנה",
    changed_hint: "{{path}} שונה מחוץ ל-Blink Editor וכבר לא מכיל את המדיה הזו. ייבאו שוב את הקובץ המקורי כדי לשחזר.",
    proxy_pending: "מכין…",
    proxy_pending_hint: "מכין תצוגה מקדימה…",
    optimizing: "מייעל ברקע",
    optimizing_hint:
      "אפשר לערוך כבר · מדיה מותאמת נבנית ברקע; הייצוא ימתין לה אוטומטית.",
    drop_to_import: "גררו קבצים לייבוא",
    proxy_mode_auto: "אוטומטי",
    proxy_mode_auto_hint: "לפי הגדרת \"העדפת פרוקסי\" של הפרויקט.",
    proxy_mode_proxy: "פרוקסי",
    proxy_mode_proxy_hint: "תמיד להציג את הקליפ מהפרוקסי ב-720p.",
    proxy_mode_original: "מקור",
    proxy_mode_original_hint: "תמיד להציג את הקליפ מהמקור.",
    actions_for: "פעולות מדיה עבור {{label}}",
    proxy_heading: "מקור התצוגה",
    analyze_shots: "ניתוח שוטים",
    analyze_shots_running: "מנתח…",
    analyze_shots_hint: "זיהוי חיתוכי שוטים בקליפ",
    remove_menu: "הסרה ממאגר המדיה",
    remove_wait_for_import: "המתינו לסיום הייבוא או בטלו אותו קודם",
    remove_title: "להסיר מדיה?",
    remove_body: "להסיר את \"{{label}}\" מהפרויקט?",
    remove_unused_note:
      "קובץ המקור נשאר בדיסק. אי אפשר לבטל הסרה של מדיה שלא בשימוש.",
    remove_in_use_title: "המדיה בשימוש",
    remove_in_use_body_one:
      "\"{{label}}\" בשימוש בקליפ {{count}} בציר הזמן. ההסרה תסיר גם:",
    remove_in_use_body_other:
      "\"{{label}}\" בשימוש ב-{{count}} קליפים בציר הזמן. ההסרה תסיר גם:",
    remove_in_use_note:
      "אפשר לבטל את השינוי בציר הזמן. קובץ המקור נשאר בדיסק.",
    // Last rungs of a reference row's naming chain, for a layer the renderer's
    // snapshot cannot place (`panels/mediaReferences.ts`).
    reference_unknown_layer: "קליפ {{id}}",
    reference_unknown_track: "ערוץ לא ידוע",
    remove_cancel: "ביטול",
    remove_confirm: "הסרה",
    remove_force_confirm_one: "הסרת מדיה + קליפ {{count}}",
    remove_force_confirm_other: "הסרת מדיה + {{count}} קליפים",
    removing: "מסיר…",
    remove_failed: "לא ניתן להסיר את המדיה: {{detail}}",
    // Group cards, in the same pool list as the media ones.
    // A composition whose last inner layer was deleted. It has no window to
    // place, so the card is not draggable — the hint is what says why.
    groups_empty_hint: "הקבוצה ריקה. פתחו אותה והוסיפו קליפ.",
    // A composition no Group clip references. Not "unused": everything in the
    // pool is unused until it is placed, and this state means the opposite —
    // it WAS placed, the last clip is gone, and the composition is now the only
    // thing holding it.
    groups_isolated: "מבודד",
    groups_refs_one: "הפניה {{count}}",
    groups_refs_other: "{{count}} הפניות",
    groups_actions_for: "פעולות קבוצה עבור {{label}}",
    groups_delete: "מחיקת קבוצה",
    groups_delete_hint: "הסרת הקבוצה מהפרויקט",
    groups_delete_in_use:
      "הקבוצה עדיין מוצגת בקליפ קבוצה. מחקו או פרקו קודם את הקליפים האלה.",
    groups_rename_title: "שינוי שם קבוצה",
    groups_rename_confirm: "שינוי שם",
  },
  preview: {
    ratio_custom_size: "מידה מותאמת…",
    ratio_custom_title: "מידת פריים מותאמת",
    ratio_width: "רוחב בפיקסלים",
    ratio_height: "גובה בפיקסלים",
    ratio_apply: "שינוי המידה",
    title: "נגן",
    quality_short_full: "מלאה",
    quality_short_half: "חצי",
    quality_short_quarter: "נמוכה",
    menu: "תפריט הנגן",
    save_frame: "שמירת הפריים הזה כתמונה…",
    save_frame_title: "שמירת פריים",
    save_frame_failed: "לא ניתן לשמור את הפריים. בדקו שאפשר לכתוב לתיקייה ונסו שוב.",
    zoom_in: "הגדלת התצוגה",
    zoom_out: "הקטנת התצוגה",
    more: "עוד אפשרויות נגן",
    duration: "אורך כולל",
    options_label: "אפשרויות תצוגה",
    minimap: "גררו את הריבוע כדי לזוז בתמונה",
    ratio_label: "צורת הפריים",
    ratio_custom: "מותאם",
    quality_label: "איכות תצוגה (לא משפיעה על הייצוא)",
    quality_full: "מלאה: כל הפרטים",
    quality_half: "חצי: ניגון חלק יותר",
    quality_quarter: "נמוכה: לפרויקטים כבדים",
    fullscreen: "מסך מלא",
    fullscreen_exit: "יציאה ממסך מלא",
    edit_text: "עריכת טקסט",
    empty_hint: "הוסיפו קליפ כדי להתחיל תצוגה מקדימה",
    preparing: "מכין תצוגה מקדימה…",
    // Shown over the preview while the export pipeline holds its decoders:
    // an export, or an agent's `render_frames`.
    suspended_export: "מייצא",
    suspended_export_preparing: "מכין ייצוא",
    export_capacity: "התצוגה ממתינה למשאבים בזמן שהייצוא רץ.",
    suspended_agent: "סוכן צופה",
    // What the preview renders. The list names the timeline and every Group;
    // the default follows whichever timeline holds the keyboard.
    target_label: "מה התצוגה מציגה",
    target_follow_focus: "לפי הפוקוס",
    // Percentages are composition pixels per device pixel, so 100 % is the
    // "actual detail" reading. Fit is a mode, not a percentage: it re-fits
    // when the panel is resized.
    zoom_label: "זום בתצוגה",
    zoom_fit: "התאמה",
    zoom_percent: "{{percent}}%",
    // The grid row beside the render target, shown while the grid is on.
    grid_label: "רשת",
    grid_columns: "עמודות",
    grid_rows: "שורות",
    grid_vertical_lines: "קווי רשת אנכיים",
    grid_horizontal_lines: "קווי רשת אופקיים",
    grid_hide: "הסתרת קווי הרשת (ההצמדה נשארת)",
    grid_show: "הצגת קווי הרשת",
    // The status-area note while the canvas fallback renderer (no WebGPU or
    // WebGL2) cannot draw something on screen (rendererCapability.ts).
    renderer_limit: "לא הכול מצויר",
    renderer_limit_hint:
      "המחשב הזה מצייר את התצוגה בגיבוי {{renderer}} (בלי WebGPU או WebGL2), שלא יכול לצייר כאן את {{features}}, ולכן הקליפים מוצגים בלעדיהם. ייצוא ובדיקות פריים דוחים פריימים כאלה. לתיקון, הפעילו האצת חומרה או השתמשו במחשב עם דרייבר GPU תקין.",
    renderer_feature_effects: "אפקטים",
    renderer_feature_crop: "חיתוך",
    renderer_feature_transitions: "מעברים",
    renderer_feature_separator: ",",
  },
  timeline: {
    picture_submenu: "תמונה",
    close_gap: "סגירת הרווח",
    track_hide: "הסתרה",
    track_mute: "השתקה",
    track_solo: "השמעה בלעדית",
    track_lock: "נעילה",
    badge_disabled: "כבוי",
    badge_reversed: "מתנגן לאחור",
    badge_effects: "אפקטים: {{count}}",
    badge_keyframes: "יש קייפריימים",
    badge_speed: "מהירות {{rate}}×",
    video_fade_in: "פייד כניסה לווידאו",
    video_fade_out: "פייד יציאה לווידאו",
    volume_line: "עוצמה {{volume}} · גררו למעלה או למטה",
    volume_silent: "שקט",
    // The Review lane's header cell (ReviewLane.tsx): the row of tack chips.
    review_lane: "הערות נעץ",
    empty_placeholder: "ציר זמן (ייבאו קליפ או בחרו מוטיב כדי להתחיל)",
    empty_ab_roll:
      "אין כאן תוכן A/B roll. גררו קליפ ל-$t(tracks.roles.a-roll) או ל-$t(tracks.roles.b-roll), או לחצו {{key}} כדי לעבור לכל הערוצים.",
    resize_track_hint: "גרירה לשינוי גובה הערוץ",
    track_mute_hint: "השתקת {{name}} (משפיע על הייצוא)",
    track_silenced_hint: "{{name}} שקט כי ערוץ אחר בסולו. לחצו להשתקה עצמאית.",
    track_solo_hint: "סולו ל-{{name}} (משפיע על הייצוא). {{mod}}-לחיצה לסולו רק בערוץ הזה.",
    track_restore_hint: "החזרת הפלט של הערוץ (משפיע על הייצוא)",
    track_eye_hint: "הסתרת הפלט של הערוץ (משפיע על הייצוא)",
    track_lock_hint: "נעילת הערוץ לעריכה",
    drop_collision: "חופף למדיה קיימת",
    drop_locked: "הערוץ נעול",
    clip_lock_hint: "נעול. בחרו כדי לבדוק; בטלו נעילה במאפיינים כדי לערוך.",
    clip_track_lock_hint: "הערוץ נעול. בחרו כדי לבדוק; בטלו את נעילת הערוץ כדי לערוך.",
    // The selected gap's tooltip — the shape a clip's own title has (`Video:
    // start → end`), with the gap named where the kind would be.
    gap_title: "רווח: {{start}} → {{end}}",
    // A Group released inside itself, or inside a Group it already contains.
    drop_cycle: "קבוצה לא יכולה להכיל את עצמה",
    drop_spawn_hint: "שחררו כדי ליצור ערוץ",
    drop_spawn_drag_hint: "גררו לכאן קליפ כדי ליצור ערוץ",
    delete_track: "מחיקת הערוץ והקליפים",
    reorder_track: "גרירה לשינוי סדר {{name}}",
    reorder_track_reserved: "ערוצי A/B roll שומרים על הסדר היחסי",
    reorder_track_locked: "בטלו את נעילת הערוץ והקליפים כדי לשנות סדר",
    track_move_up: "העלאת הערוץ",
    track_move_down: "הורדת הערוץ",
    track_move_top: "הערוץ לראש",
    track_move_bottom: "הערוץ לתחתית",
    track_move_dragging: "מזיז את {{name}} · קליפים: {{count}}",
    track_move_above: "הצבה מעל {{name}}",
    track_move_below: "הצבה מתחת {{name}}",
    delete_track_hint: "מחיקת הערוץ וכל הקליפים שלו. ביטול פעולה מחזיר את הכול.",
    toggle_keyframe_lanes: "פתיחת שורות פריימי מפתח",
    mode_ab_roll_hint: "A/B Roll, ערוצים אחרים מוסתרים. לחצו להצגת הכול.",
    mode_all_tracks_hint: "כל הערוצים, כלום לא מוסתר. לחצו ל-A/B Roll.",
    // Context-menu entries for the right-click menu on layers.
    separate_audio: "הפרדת השמע לערוץ חדש",
    prebake_now: "אפייה מראש עכשיו",
    mark_shot_cuts: "סימון חיתוכי שוטים",
    mark_shot_cuts_hint:
      "זיהוי גבולות השוטים בקליפ והוספת סמן בכל אחד.",
    rename: "שינוי שם",
    // The Group rows, gated on the right-clicked clip's kind.
    open_group: "פתיחת קבוצה",
    rename_group: "שינוי שם קבוצה…",
    // Accessible name for the Group clip's inline composition-name editor.
    group_label: "שם הקבוצה",
    // A Group with no stored name. The number is its creation order among the
    // unnamed ones (`lib/layerName.ts`), which is what makes two unnamed
    // Groups tellable apart on the timeline.
    group_derived_name: "קבוצה {{n}}",
    // The two source-window affordances on a Group clip. Hatched tail: the
    // composition is shorter than the window, so the clip's end shows nothing.
    // Tick: the composition is longer, so there is content to trim out to.
    group_overhang: "אחרי סוף {{label}} — כאן לא מוצג כלום",
    group_more_content: "{{label}} ארוך יותר — גררו את הקצה כדי לקבל עוד",
    // Tooltip of the `⚑N` badge on a Group clip. The count reaches through
    // every composition nested inside, so the sentence says "inside" rather
    // than naming a timeline — the marks are not all on one.
    group_marker_count_one: "סמן {{count}} בפנים — לחצו לפתיחת הקבוצה",
    group_marker_count_other:
      "{{count}} סמנים בפנים — לחצו לפתיחת הקבוצה",
    // Accessible name for the label tab's inline editor.
    // Tooltip of the `+N` badge on a link whose members sit on filtered lanes.
    link_hidden_members_one:
      "קליפ מקושר {{count}} בערוץ מוסתר — לחצו להצגה",
    link_hidden_members_other:
      "{{count}} קליפים מקושרים בערוצים מוסתרים — לחצו להצגת הבא",
    // The marker menu names its subject: its target is a ~5 px glyph, so a
    // bare "Delete" would leave "of what?" to a tooltip the menu just covered.
    delete_marker: "מחיקת סמן",
    // The two anchoring rows, in the glossary's words (CONTEXT.md). "Attach to
    // clip" names its target the way "Delete marker" does — the row acts on the
    // marker but what it needs from the user is a clip.
    attach_marker: "הצמדה לקליפ",
    detach_marker: "ניתוק",
    // Accessible name for the lane header's inline rename field — the visible
    // label it replaces is the lane's own name.
    rename_track_label: "שינוי שם {{label}}",
    enable_layer: "הפעלת קליפ",
    disable_layer: "השבתת קליפ",
    enable_layers_one: "הפעלת קליפ {{count}}",
    enable_layers_other: "הפעלת {{count}} קליפים",
    disable_layers_one: "השבתת קליפ {{count}}",
    disable_layers_other: "השבתת {{count}} קליפים",
    enabled_tracks_locked: "בטלו את נעילת הקליפים והערוצים כדי להפעיל או להשבית",
    bake_dot_queued: "אפייה מראש בתור",
    bake_dot_paused: "אפייה מראש מושהית",
    bake_dot_retrying: "מנסה שוב לאפות",
    bake_dot_warming: "מתחמם…",
    bake_dot_preview_ready: "התצוגה מוכנה",
    bake_dot_baking: "אופה מראש…",
    bake_dot_ready: "אפוי",
    bake_dot_error: "האפייה נכשלה",
    audio_slipped: "השמע זז {{offset}} מהווידאו",
    // The cut menu's transition row (shown when the right-click lands within
    // the tolerance band of a cut between adjacent visual layers) and the
    // rows of its submenu; Crossfade there is `transitions.kind_crossfade`.
    add_transition_submenu: "הוספת מעבר",
    add_transition_entry_wipe: "ניגוב · {{direction}}",
    add_transition_entry_slide: "החלקה · {{direction}}",
    // The whole action in one phrase, for a surface with no parent row to
    // say "add" (the Transitions panel's cards).
    add_transition_crossfade: "הוספת מיזוג",
    add_transition_wipe: "הוספת ניגוב · {{direction}}",
    add_transition_slide: "הוספת החלקה · {{direction}}",
    transition_chip_title: "מעבר {{kind}} · {{start}} → {{end}}",
    // Chip context-menu submenu triggers; kind/direction values reuse
    // `transitions.*`, delete reuses `property_panel.transition_delete`.
    transition_menu_kind: "סוג",
    transition_menu_direction: "כיוון",
    transition_menu_duration: "משך",
    transition_menu_duration_preset: "{{seconds}} שנ׳",
    // The marker lane's own header cell: what the row under the ruler is.
    marker_lane: "סמנים",
    // Hover text for a mark in the marker lane; `label` falls back to
    // `$t(kinds.marker)` at the call site. Which pattern a marker gets is
    // MarkerLane.tsx's `markerTitle`.
    marker_tooltip_point: "{{label}} · {{timecode}}",
    marker_tooltip_region: "{{label}} · {{start}} – {{end}}",
  },
  // Derived track names (`lib/trackName.ts`): what a lane is called when the
  // user has not named it. Kebab role keys so the lookup is the wire value
  // itself. Nested into `timeline.empty_ab_roll` with `$t(…)` so the hint names
  // lanes the way their headers do instead of quoting one language.
  tracks: {
    roles: {
      "a-roll": "וידאו ראשי",
      "b-roll": "וידאו שכבה",
      "audio-a": "שמע ראשי",
      "audio-b": "שמע שכבה",
      caption: "כתוביות",
    },
    positional: "ערוץ {{n}}",
  },
  transitions: {
    kind_crossfade: "מיזוג",
    kind_wipe: "ניגוב",
    kind_slide: "החלקה",
    // Direction = MOTION direction (industry convention): "Wipe left" sweeps
    // the reveal boundary right-to-left; "Slide left" enters from the right.
    direction_left: "שמאלה",
    direction_right: "ימינה",
    direction_up: "למעלה",
    direction_down: "למטה",
    // Why the apply surfaces (strip button, panel cards) are disabled —
    // shared so every outlet explains the same precondition the same way.
    no_target: "אין חיתוך בין שני קליפים חזותיים סמוכים",
    // Failure copy moved to `errors.*` (errors/formatCommandError.ts).
  },
  playhead_panel: {
    section_label: "קליפים בערוצים מוסתרים ליד ראש הניגון",
    // A row's leading time value: unit letters, not a timecode (see
    // `formatPlayheadDelta`). The phrase around the value is what saves every row a
    // printed field name, so a translation has to keep the relation it states —
    // reducing any of these to the bare number puts the ambiguity back.
    delta_frames: "{{f}}f",
    delta_sec_frames: "{{s}}s {{f}}f",
    delta_min_sec: "{{m}}m {{s}}s",
    delta_hour_min: "{{h}}h {{m}}m",
    delta_future: "בעוד {{value}}",
    delta_past: "לפני {{value}}",
    delta_remaining: "נשארו {{value}}",
    // The field names themselves, spent where they cost no width: the
    // accessible name and the hover title. The printed value stays terse; these
    // say in full what it measures.
    delta_future_aria: "מתחיל {{value}} אחרי ראש הניגון",
    delta_past_aria: "הסתיים {{value}} לפני ראש הניגון",
    delta_remaining_aria: "נשארו {{value}} לניגון",
    duration_aria: "משך {{value}}",
    // The ±Δ window dial. `value` is pre-formatted (playheadItems.ts) and never a
    // count, so these keys take no i18next plural suffixes.
    window_label: "חלון ראש הניגון",
    window_seconds: "{{value}} שנ׳",
    window_minutes: "{{value}} דק׳",
    // The chips are checkboxes in any combination, and checking none is the
    // unfiltered state — so `filter_empty` must describe a set, not one kind.
    filter_label: "סינון פריטים ליד ראש הניגון לפי סוג",
    cat_video: "וידאו",
    cat_audio: "שמע",
    cat_text: "טקסט",
    filter_empty: "אין ליד ראש הניגון פריטים מהסוגים שסומנו",
    section_at_playhead: "מתנגן עכשיו",
    section_nearby: "בסביבה",
    at_playhead_empty: "כרגע לא מתנגן כלום",
    goto: "קפיצה לתחילת הקליפ",
    rename_label: "שינוי שם {{label}}",
    restack_grip: "גרירה לשינוי סדר השכבות של {{label}}",
    row_menu: "שינוי סדר {{label}}",
    restack_forward: "קדימה שלב",
    restack_backward: "אחורה שלב",
    restack_front: "לחזית",
    restack_back: "לרקע",
    restack_above_track: "מעל {{label}}",
    restack_below_track: "מתחת {{label}}",
    reference_empty: "אין תוכן חזותי",
    reference_filtered: "התוכן מסונן",
    linked: "מקושר",
    link_menu: "קישור {{label}}",
    unlink: "ביטול קישור",
    all_tracks_title: "כל הערוצים",
    all_tracks_msg:
      "כל הערוצים כבר בציר הזמן — אין כאן שום דבר מוסתר להציג.",
    all_tracks_hint: "לחצו <key>{{key}}</key> כדי לחזור ל-A/B Roll.",
    empty_title: "אין כלום ליד ראש הניגון",
    empty_msg:
      "אין קליפים מערוצים מוסתרים בטווח ±{{window}} מראש הניגון. הזיזו את ראש הניגון או הרחיבו את החלון למעלה.",
  },
  agent_panel: {
  // The agent view's Jump: the preview's time only, never a selection.
  "jump": "הזזת ראש הניגון לתחילתו",
  "jump_elsewhere": "לא מתנגן בסרט — אתרו אותו בעורך",
  "service_unknown": "מצב MCP לא זמין",
  "service_ready": "שירות MCP מוכן",
  "service_offline": "שירות MCP לא מחובר",
  "connection_settings": "הגדרות חיבור סוכן",
  "last_activity": "בקשה אחרונה · {{time}}",
  "listening": "שומע הערות נעץ חדשות",
  "no_connections": "אין לקוחות רשומים",
  "connection_note": "חיבור רשום לא מבטיח שהלקוח עדיין מחובר.",
  "running_count": "{{count}} פעולות רצות",
  "no_running": "אין פעולות רצות",
  "end_session": "סיום הפעלת העבודה",
  "end_short": "סיום",
  "end_hint": "מסיים את ההפעלה ומשחרר את הנעילה. משימות שרצות וקריאות סוכן נוספות יכולות להמשיך.",
  "locked": "ביטול פעולה נעול",
  "unlock": "שחרור נעילת הביטול",
  "filter": "סינון פעילות",
  "filter_all": "כל הפעילות",
  "filter_errors": "כשלונות",
  "errors_only": "הצגת כשלונות בלבד",
  "latest": "חזרה לאחרון",
  "truncated": "{{count}} פעילויות ישנות לא מוצגות.",
  "loading": "טוען פעילות…",
  "no_errors": "אין פעולות שנכשלו.",
  "empty": "פעילות הסוכן תופיע כאן כשלקוח יתחיל לעבוד.",
  "operation_count": "{{count}} פעילויות",
  "disconnected": "החיבור נסגר",
  "session_ended": "ההפעלה הסתיימה",
  "session_active": "הפעלה פעילה",
  "retention": "פעילות אחרונה מאז פתיחת הפרויקט. לא משוחזרת בפתיחה מחדש.",
  "running": "רץ",
  "done": "הושלם",
  "error": "נכשל",
  "cancelled": "בוטל",
  "reverted": "שוחזר לאחור",
  "partial": "שוחזר חלקית",
  "reads": "קריאות פרויקט ומדיה · {{count}}",
  "restored": "שוחזר ל-\"{{label}}\"",
  "checkpoint_missing": "נקודת השמירה לא זמינה",
  "client": "לקוח",
  "user": "אתם",
  "tool": "כלי",
  "time": "התחיל",
  "locate": "איתור האובייקט",
  "object_missing": "האובייקט כבר לא קיים",
  "arguments": "פרמטרי הקריאה",
  "tabs": "אזורי חלונית הסוכן",
  "tab_activity": "פעילות",
  "tab_tacks": "הערות נעץ",
  "tab_changes": "שינויים",
  "show_changes": "הצגת השינויים בציר הזמן",
  "highlight_active": "ציר הזמן מציג את שינויי הקריאה · {{count}}",
  "highlight_reverted": "ציר הזמן מציג את שינויי הקריאה · {{count}} (בוטלו מאז)",
  "highlight_clear": "חזרה לשינויים שלא נבדקו",
  "changes_unavailable": "פרטי השינוי כבר לא זמינים: הקריאה יצאה מהיסטוריית הביטול.",
  "changes_none": "הקריאה לא שינתה את הפרויקט.",
  "tools": {
    "begin_agent_session": "התחלת הפעלת עבודה",
    "open_project": "פתיחת פרויקט",
    "create_project": "פרויקט חדש",
    "open_side_preview": "פתיחת תצוגה צדדית",
    "show_walkthrough": "הצגת הדרכה",
    "end_agent_session": "סיום הפעלת העבודה",
    "create_tacks": "הוספת הערות נעץ",
    "check_composition": "בדיקת העריכה",
    "render_frames": "הצצה בפריימים",
    "update_tack": "עדכון הערת נעץ",
    "reply_tack": "תגובה להערת נעץ",
    "delete_tacks": "הסרת הערות נעץ",
    "analyze_clip": "ניתוח קליפ",
    "analyze_audio": "ניתוח שמע המקור",
    "analyze_rhythm": "ניתוח קצב המוזיקה",
    "describe_clip": "תיאור תוכן קליפ",
    "transcribe_clip": "תמלול קליפ",
    "extract_clip_audio": "חילוץ שמע מקליפ",
    "analyze_shots_floor": "זיהוי שוטים",
    "compare_frames": "השוואת פריימים",
    "detect_pauses": "זיהוי הפסקות",
    "import_media": "ייבוא מדיה",
    "synthesize_speech": "סינתזת דיבור",
    "list_voices": "רשימת קולות",
    "apply_subtitles": "החלת כתוביות",
    "auto_split_by_shot": "פיצול לשוטים",
    "remove_pauses": "הסרת הפסקות",
    "resources/read": "קריאת משאב",
    "resources/list": "רשימת משאבים",
    "tools/list": "רשימת כלים",
    "prompts/list": "רשימת הנחיות",
    "prompts/get": "קריאת הנחיה",
    // Mutation and history tools. The panel shows these for a call that has no
    // history label yet — refused, failed, dry-run, or still running — so each
    // one is copy, never the tool name. Verbs mirror the history labels.
    "add_track": "הוספת ערוץ",
    "delete_track": "הסרת ערוץ",
    "rename_track": "שינוי שם ערוץ",
    "move_track": "הזזת ערוץ",
    "set_track_flags": "הגדרת דגלי ערוץ",
    "add_layers": "הוספת קליפים",
    "delete_layers": "מחיקת קליפים",
    "set_project_settings": "עדכון הגדרות פרויקט",
    "apply_transcripts": "הוספת כתוביות מתמלול",
    "correct_caption_text": "תיקון טקסט כתוביות",
    "restyle_captions": "עיצוב מחדש של כתוביות",
    "set_caption_look": "קביעת סגנון כתוביות",
    "restyle_to_taste": "עיצוב לפי סגנון הפרויקט",
    "list_export_presets": "רשימת תבניות ייצוא",
    "create_export_preset": "יצירת תבנית ייצוא",
    "update_export_preset": "עדכון תבנית ייצוא",
    "delete_export_preset": "מחיקת תבנית ייצוא",
    "get_export_options": "קריאת אפשרויות ייצוא",
    "start_export": "התחלת ייצוא",
    "get_export_status": "קריאת מצב ייצוא",
    "retry_export": "ייצוא מחדש",
    "cancel_export": "ביטול ייצוא",
    "export_captions": "ייצוא כתוביות",
    "set_caption_highlight": "עיצוב כתוביות",
    "merge_captions": "מיזוג כתוביות",
    "jump_to": "קפיצה לרשומה בהיסטוריה",
    "paste_layers": "שכפול קליפים",
    "rename_layer": "שינוי שם קליפ",
    "update_layer_params": "עדכון פרמטרי קליפ",
    "move_layers": "הזזת קליפים",
    "retime_layers": "שינוי מהירות קליפים",
    "trim_layer": "קיצוץ קליפ",
    "split_layer": "פיצול קליפ",
    "shift_layers": "הסטת קליפים",
    "restack_layer": "שינוי סדר קליפ",
    "set_layer_flags": "הגדרת דגלי קליפ",
    "frame_layers": "מסגור קליפים",
    "freeze_frame": "הקפאת פריים",
    "detach_audio": "חילוץ שמע",
    "cut_to_beat": "חיתוך לפי הקצב",
    "reverse_clip": "ניגון לאחור",
    "paste_attributes": "הדבקת מאפיינים",
    "save_clip_audio": "שמירת שמע של קליפ",
    "create_link": "קישור קליפים",
    "delete_link": "ביטול קישור קליפים",
    "create_group": "קיבוץ קליפים",
    "add_group_members": "הוספת קליפים לקבוצה",
    "ungroup_layer": "פירוק קבוצה",
    "rename_composition": "שינוי שם קבוצה",
    "move_layers_to_composition": "העברת קליפים לציר הזמן",
    "delete_composition": "מחיקת ציר זמן",
    "update_composition": "עדכון הגדרות ציר הזמן",
    "add_effect": "הוספת אפקט",
    "update_effect": "עדכון אפקט",
    "move_effect": "שינוי סדר אפקט",
    "delete_effect": "הסרת אפקט",
    "add_transition": "הוספת מעבר",
    "update_transition": "עדכון מעבר",
    "delete_transition": "הסרת מעבר",
    "add_marker": "הוספת סמן",
    "update_marker": "עדכון סמן",
    "delete_marker": "הסרת סמן",
    "set_marker_anchor": "עיגון או ניתוק סמן",
    "set_keyframe": "הגדרת פריים מפתח",
    "delete_keyframe": "הסרת פריים מפתח",
    "update_link": "עדכון קישור",
    "update_keyframe": "עדכון פריים מפתח",
    "read_project": "קריאת הפרויקט",
    "set_param_track": "החלפת הנפשת פרמטר",
    "get_param_track": "קריאת הנפשת פרמטר",
    "set_position": "הגדרת הנפשת מיקום",
    "translate_position": "הסטת מיקום",
    "set_role_gain": "הגדרת הגבר תפקיד",
    "set_role_flags": "השתקה או סולו לתפקיד",
    "delete_media": "הסרת מדיה",
    "undo": "ביטול פעולה",
    "redo": "ביצוע מחדש",
    "create_checkpoint": "יצירת נקודת שמירה",
    "restore_checkpoint": "שחזור נקודת שמירה",
    // Motif authoring tools (`main/mcp/motifToolDefs.ts`).
    "list_motifs": "רשימת מוטיבים",
    "read_motif": "קריאת קוד מוטיב",
    "create_motif": "יצירת מוטיב",
    "update_motif_files": "עריכת קובצי מוטיב",
    "export_motif": "ייצוא מוטיב",
    "preview_motif": "תצוגה מקדימה של מוטיב",
    "install_motif": "הצעת מוטיב לספרייה",
    "delete_motif": "הסרת מוטיב מהפרויקט"
  }
},
  // Tacks (ADR 0115): agent review marks. English says Tack; Chinese says
  // 批注 everywhere and never shows "Tack" (not 标注, not 备注).
  tacks: {
    subtitle: "הערות בינכם לבין הסוכן, על ציר הזמן",
    closed_section: "סגורות {{count}}",
    clear_closed: "ניקוי",
    clear_closed_hint: "הסרת ההערות שטופלו ושנדחו בקבוצה. אחרי הניקוי הסוכן כבר לא יוכל לקרוא מה החלטתם.",
    resolve_all: "סימון הכול כטופל",
    resolve_all_hint: "סימון כל ההערות הפתוחות בקבוצה כטופלו",
    loading: "טוען הערות נעץ…",
    empty: "הערות שהסוכן משאיר לבדיקתכם, והערות שאתם מוסיפים לסוכן, יופיעו כאן.",
    user_group: "ההערות שלכם",
    new: "הערת נעץ חדשה",
    new_hint: "כתבו לסוכן מה לשנות: בטווח הכניסה/יציאה, או בפריים של ראש הניגון. N לגרירת טווח",
    you: "אתם",
    agent: "סוכן",
    awaiting_agent_seen: "הסוכן קרא",
    awaiting_agent_unseen: "הסוכן עוד לא קרא",
    awaiting_user: "הסוכן ענה",
    reply: "תגובה",
    reply_placeholder: "תגובה… ({{keys}} לשליחה)",
    reply_send: "שליחה",
    compose: {
      title: "הערת נעץ חדשה",
      range: "טווח",
      start: "התחלה",
      end: "סיום",
      placeholder: "מה לשנות כאן?",
      hint: "הסוכן קורא את ההערות כשמבקשים ממנו — למשל \"בדוק את ההערות שלי\".",
      confirm: "הוספת הערה",
    },
    outside_session: "מחוץ להפעלת עבודה",
    earlier_session: "הפעלת עבודה קודמת",
    group_count: "{{open}} פתוחות מתוך {{count}}",
    kind_note: "הערה",
    kind_issue: "בעיה",
    kind_question: "שאלה",
    kind_user: "ההערה שלכם",
    status_open: "פתוחה",
    status_resolved: "טופלה",
    status_dismissed: "נדחתה",
    state_unplaced: "הקומפוזיציה שלה כבר לא קיימת",
    unplaced_hint: "הקומפוזיציה שלה כבר לא קיימת, ולכן אי אפשר לאתר או להמיר אותה",
    outdated: "התוכן השתנה",
    outdated_hint: "מה שמתנגן בטווח השתנה אחרי שהסוכן כתב — בדקו אם זה עדיין רלוונטי",
    changed: "השתנה",
    changed_hint: "מה שמתנגן בטווח השתנה אחרי שכתבתם, בדרך כלל בעריכת הסוכן — בדקו, ואז סמנו כטופל או הגיבו",
    locate: "איתור בציר הזמן",
    resolve: "טופל",
    resolve_hint: "טופל: פעלתם לפי ההערה",
    dismiss: "דחייה",
    dismiss_hint: "דחייה: ההערה לא חשובה",
    reopen: "פתיחה מחדש",
    convert: "המרה לסמן",
    convert_hint: "הוספת סמן רגיל כאן עם התווית וההערה (ניתן לביטול), והסרת הערת הנעץ",
    no_body: "אין פרטים.",
    band_tooltip: "הערת נעץ: {{label}} · {{time}}",
    // The Review lane's group chip: tacks that would overlap, as one chip — its
    // hover title's first line, and each row of its menu.
    band_group_one: "הערת נעץ {{count}} כאן",
    band_group_other: "{{count}} הערות נעץ כאן",
    group_item: "{{kind}} · {{label}}",
    retention: "הערות נעץ נשמרות רק עד סגירת הפרויקט. הן לא נשמרות ולא מיוצאות.",
  },
  changes: {
    subtitle: "שינויים שעוד לא אושרו, כולל שלכם",
    // The bar over the list: with no range focused, how many there are and
    // how long, and the way into them (review, a Group's way out to the
    // film); with one focused, its line, a stepper through its changes,
    // play, the neighbouring ranges around a count that goes back to all.
    range_bar: {
      label: "טווח שהשתנה",
      review: "בדיקה",
      total_one: "מקום {{count}}, {{duration}} בסך הכול",
      total_other: "{{count}} מקומות, {{duration}} בסך הכול",
      total_cuts_one: "נקודת חיתוך {{count}}",
      total_cuts_other: "{{count}} נקודות חיתוך",
      group_total: "הקבוצה הזו: {{total}}",
      group_none: "אין טווחים שהשתנו בקבוצה הזו",
      film_one: "הסרט: {{count}}",
      film_other: "הסרט: {{count}}",
      film_hint: "פתחו את ציר הזמן הראשי לבדיקת טווחי הסרט כולו",
      play: "ניגון",
      spot: "{{index}} מתוך {{count}}",
      step: "שינוי {{index}} מתוך {{count}}",
      all_one: "כל ה-{{count}}",
      all_other: "כל ה-{{count}}",
      back_one: "חזרה לכל ה-{{count}} (Esc)",
      back_other: "חזרה לכל ה-{{count}} (Esc)",
      prev: "הטווח הקודם",
      next: "הטווח הבא",
      scrubber: "גרירה בתוך הטווח",
      hide_confirmed: "הסתרת מאושרים",
      show_confirmed: "הצגת מאושרים",
    },
    // A changed range as a row of the Changes list (ADR 0195).
    spot: {
      count_one: "שינוי {{count}}",
      count_other: "{{count}} שינויים",
      also_hint: "השינוי משפיע גם על {{at}}. לחצו כדי לעבור לשם",
      also_label: "השינוי משפיע גם על",
      seen_on: "סימון כלא מאושר",
      seen_off: "סימון כמאושר",
      expand_details: "הצגת פרטי השינוי",
      collapse_details: "הסתרת פרטי השינוי",
      other_timeline_one: "טווח {{count}} לאישור",
      other_timeline_other: "{{count}} טווחים לאישור",
      other_timeline_done_one: "טווח {{count}} אושר",
      other_timeline_done_other: "{{count}} טווחים אושרו",
      open_group: "פתיחת קבוצה",
      open_film: "פתיחת הסרט",
      open_in_editor: "פתיחה בעורך",
      with_film: "מאושר עם הסרט",
      all_confirmed_hidden: "כל הטווחים כאן אושרו",
      show_confirmed_action: "הצגת מאושרים",
      tack_hint: "הוספת הערת נעץ",
      tacks_one: "הערה פתוחה {{count}} כאן",
      tacks_other: "{{count}} הערות פתוחות כאן",
      still_hint: "שינויים שלא משנים מה שמתנגן בציר הזמן: שמות, סמנים, מאגר המדיה, קליפ שהוזז בלי לשנות את הניגון",
    },
    approve_all: "אישור הכול",
    approve_all_hint: "אישור כל השינויים, כולל שלכם, וניקוי הרשימה. אי אפשר לבטל אישור. עדיין אפשר לשחזר נקודת שמירה מההיסטוריה.",
    revert_all: "ביטול כל השינויים",
    revert_all_hint: "ביטול כל השינויים, כולל שלכם. \"ביטול פעולה\" מחזיר את כולם.",
    revert_all_locked: "ההיסטוריה נעולה — שחררו כדי לבטל",
    approve_stale: "השינויים התעדכנו — בדקו שוב. שום דבר לא אושר.",
    // In the toolbar; the full sentence is its title.
    approve_stale_short: "לא אושר כלום: הרשימה השתנתה",
    revert_stale: "השינויים התעדכנו — בדקו שוב. שום דבר לא בוטל.",
    revert_stale_short: "לא בוטל כלום: הרשימה השתנתה",
    still_note_one: "שינוי {{count}} לא משנה את הניגון",
    still_note_other: "{{count}} שינויים לא משנים את הניגון",
    structural_note_one: "ועוד שינוי {{count}} בפיצול, קישור או ערוץ, שיאושר או יבוטל עם הטווחים",
    structural_note_other: "ועוד {{count}} פיצולים, קישורים ושינויי ערוצים, שיאושרו או יבוטלו עם הטווחים",
    still_show: "הצגה",
    still_hide: "הסתרה",
    scope_source: "מקור",
    scope_source_hint: "עורך את חבילת המוטיב עצמה — חל בכל מקום שבו היא בשימוש",
    scope_global: "כללי",
    scope_global_hint: "שינוי הגדרה כללית — חל על כל טווח מושפע",
    locate: "איתור בציר הזמן",
    loading: "טוען שינויים…",
    empty: "אין מה לבדוק.",
    no_baseline: "הבדיקה מתחילה מהעריכה הראשונה של הסוכן, וכוללת את העריכות שלכם מאז.",
    retention: "רשימת השינויים לא נשמרת אחרי סגירת הפרויקט. כדי לבטל שינוי, השאירו הערה לסוכן או ערכו בחזרה.",
    group_root: "ציר הזמן הראשי",
    group_project: "פרויקט",
    group_gone: "קבוצה שהוסרה",
    group_count: "{{count}} לא נבדקו",
    class_added: "נוסף",
    class_removed: "הוסר",
    class_modified: "שונה",
    // After a change's line, where the film shows the change less loudly
    // than its class says (ADR 0169).
    weight_quiet: "מתנגן אותו דבר",
    weight_soft: "רק יציאה מסנכרון",
    // The diff stat at the start of the Changes toolbar (+ − ~).
    stats: {
      label: "טווחים לאישור:",
      added: "נוסף",
      removed: "הוסר",
      modified: "שונה",
      confirmed_one: "הטווח אושר",
      confirmed_other: "כל ה-{{count}} אושרו",
      confirmed_elsewhere_one: "אושר כאן · נשארו {{count}} במקומות אחרים",
      confirmed_elsewhere_other: "אושר כאן · נשארו {{count}} במקומות אחרים",
    },
    range: {
      cut: "נחתך {{duration}}",
      inserted: "נוסף {{duration}}",
      added: "{{what}} נוסף",
      removed: "{{what}} הוסר",
      modified: "{{what}} השתנה",
      resized: "{{before}} → {{duration}}",
      what_picture: "תמונה",
      what_audio: "צליל",
      what_content: "תוכן",
      gap_added: "הרווח התארך · {{duration}}",
      gap_removed: "הרווח התקצר · {{duration}}",
      only_audio: "שמע בלבד",
      only_picture: "תמונה בלבד",
      sync: "תמונה וצליל בהפרש {{offset}}",
      sync_picture: "קליפי תמונה בהפרש {{offset}}",
      sync_sound: "קליפי שמע בהפרש {{offset}}",
      out_of_sync: "לא מסונכרן · {{duration}}",
      sound_later: "{{sound}} {{lag}} אחרי התמונה",
      sound_earlier: "{{sound}} {{lag}} לפני התמונה",
      sound: "צליל",
      seconds: "{{value}} שנ׳",
    },
    kind_Layer: "קליפ",
    kind_Marker: "סמן",
    kind_Transition: "מעבר",
    kind_Link: "קישור",
    kind_AudioRole: "תפקיד שמע",
    kind_Media: "מדיה",
    role_title: "מיקס {{name}}",
    kind_Motif: "מוטיב",
    motif_title: "מוטיב {{name}}",
    kind_Track: "ערוץ",
    kind_Composition: "קבוצה",
    aspect_placement: "הצבה",
    aspect_timing: "תזמון",
    aspect_retime: "מהירות",
    aspect_params: "מאפיינים",
    aspect_keyframes: "פריימי מפתח",
    aspect_effects: "אפקטים",
    aspect_label: "שם",
    aspect_flags: "פעיל / נעול",
    aspect_content: "קבצים",
    // Snapshot facts, with explicit before/after timing values (ADR 0116).
    detail: {
      length_added: "באורך {{s}} שנ׳",
      length_removed: "נמחקו {{s}} שנ׳",
      time_start: "התחלה {{from}} → {{to}} שנ׳",
      trim_start_cut: "נחתכו {{s}} שנ׳ מההתחלה",
      trim_start_extend: "ההתחלה הוארכה ב-{{s}} שנ׳",
      trim_end_cut: "נחתכו {{s}} שנ׳ מהסוף",
      trim_end_extend: "הסוף הוארך ב-{{s}} שנ׳",
      time_end: "סוף {{from}} → {{to}} שנ׳",
      time_source_start: "התחלת המקור {{from}} → {{to}} שנ׳",
      time_source_end: "סוף המקור {{from}} → {{to}} שנ׳",
      track_from_to: "הוזז מ-{{from}} ל-{{to}}",
      track_to: "הוזז ל-{{to}}",
      track_other: "עבר לערוץ אחר",
      composition_to: "עבר ל-\"{{name}}\"",
      composition_other: "עבר לציר זמן אחר",
      speed: "מהירות {{from}} → {{to}}",
      speed_changed: "המהירות השתנתה",
      gain: "הגבר {{from}} → {{to}} dB",
      list_separator: ",",
      names_more: "{{names}} ועוד {{count}}",
      keyframes: "פריימי מפתח של {{names}}",
      effect_added: "נוסף אפקט \"{{name}}\"",
      effect_added_any: "נוסף אפקט",
      effect_removed: "הוסר אפקט \"{{name}}\"",
      effect_removed_any: "הוסר אפקט",
      effect_changed: "עודכן אפקט \"{{name}}\"",
      effect_changed_any: "עודכן אפקט",
      label: "שונה שם",
      enabled: "מופעל",
      disabled: "הושבת",
      locked: "ננעל",
      unlocked: "שוחרר",
    },
    from_session: "מ: {{reason}}",
    n_clips_one: "קליפ {{count}}",
    n_clips_other: "{{count}} קליפים",
    n_markers_one: "סמן {{count}}",
    n_markers_other: "{{count}} סמנים",
    group_badge_one: "מכיל שינוי {{count}} שלא נבדק",
    group_badge_other: "מכיל {{count}} שינויים שלא נבדקו",
    group_badge_activity_one: "מכיל שינוי {{count}}",
    group_badge_activity_other: "מכיל {{count}} שינויים",
    ghost_label: "קליפ שהוסר, מיקום בסיס {{start}} – {{end}}",
    // An activity's highlight compares against the project before that call,
    // not against the review baseline.
    ghost_label_activity: "קליפ שהוסר, מיקום לפני הקריאה {{start}} – {{end}}",
    before_label: "מיקום בסיס",
    before_label_activity: "מיקום לפני הקריאה",
    // A row's place, in the seconds its facts speak; the timecode is its tooltip.
    position_span: "עכשיו {{start}} – {{end}} שנ׳",
    position_point: "עכשיו ב-{{t}} שנ׳",
    before_span: "מיקום בסיס {{start}} – {{end}} שנ׳",
    before_point: "מיקום בסיס {{t}} שנ׳",
    before_span_activity: "מיקום לפני הקריאה {{start}} – {{end}} שנ׳",
    before_point_activity: "מיקום לפני הקריאה {{t}} שנ׳",
    track_title: "ערוץ \"{{name}}\"",
    was_label: "לפני כן {{start}} – {{end}} שנ׳",
    ghost_tag: "הוסר {{start}} – {{end}} שנ׳",
    ghost_tag_activity: "הוסר · לפני הקריאה {{start}} – {{end}} שנ׳",
    was_label_activity: "לפני הקריאה {{start}} – {{end}} שנ׳",
    marker_ghost_label: "סמן שהוסר \"{{label}}\", מיקום בסיס {{at}}",
    marker_ghost_label_activity: "סמן שהוסר \"{{label}}\", מיקום לפני הקריאה {{at}}",
    // A clip tooltip's line for its review mark: the class, then what it did.
    clip_title: "{{cls}}: {{what}}",
  },
  agent_mode: {
    exit: "יציאה לעורך",
    exit_hint: "חזרה לעורך המלא. הפעלת העבודה ונעילת הביטול לא משתנות.",
    restore: "שחזור",
    restore_hint: "החזרת הפרויקט לנקודת השמירה הזו — אפשר לבטל את השחזור.",
    resize_record_panel: "שינוי גודל חלונית ההקלטה",
  },
  errors: {
    refresh_failed: "רענון: {{detail}}",
    // Curated refusal copy (errors/formatCommandError.ts). Names are resolved
    // before interpolation — {{incoming}}/{{blocking}}/{{layer}} are display
    // names, never uuids.
    layer_overlap:
      "אי אפשר להציב את \"{{incoming}}\" שם — יחפוף את \"{{blocking}}\" ב-{{track}}.",
    track_locked: "{{track}} נעול.",
    layer_locked: "{{layer}} נעול. בטלו נעילה לפני עריכה.",
    motif_in_use_one: "המוטיב \"{{motif}}\" בשימוש בקליפ {{count}}. הסירו אותו קודם.",
    motif_in_use_other: "המוטיב \"{{motif}}\" בשימוש ב-{{count}} קליפים. הסירו אותם קודם.",
    track_not_empty: "ב-{{track}} עדיין יש קליפים.",
    track_not_removable: "{{track}} שמור ואי אפשר להסיר אותו.",
    link_locked_member:
      "\"{{layer}}\" מקושר לקליפ הנעול \"{{locked}}\".",
    trim_edge_out_of_range:
      "אי אפשר לקצץ את \"{{layer}}\" ל-{{time}} — מחוץ לטווח הקליפ.",
    split_outside_layer:
      "אי אפשר לפצל את \"{{layer}}\" ב-{{time}} — המיקום מחוץ לקליפ.",
    transition_insufficient_handle:
      "ל-\"{{layer}}\" יש רק {{available}} של חומר עודף — לא מספיק למעבר הזה.",
    transition_restore_collision:
      "הסרת המעבר דורשת להזיז את \"{{layer}}\" אחורה, אבל המקום תפוס.",
    transition_duration_out_of_range:
      "המעבר לא יכול להיות באורך {{duration}}: לקליפים בחיתוך הזה אין מספיק מקום.",
    transition_duration_out_of_range_carried:
      "המעבר לא יכול להיות באורך {{duration}}: מיזוג הצליל בחיתוך גדל איתו, ולקליפי השמע אין מספיק מקום.",
    transition_duration_mismatch:
      "זה ישבור את המעבר \"{{transition}}\": אחד הקליפים שלו יזוז בלי השני. הסירו קודם את המעבר.",
    transition_participants_share_link:
      "\"{{from}}\" ו-\"{{to}}\" באותו קישור — הזזת אחד גוררת את השני, ולכן אי אפשר ליצור חפיפה. בטלו את הקישור קודם.",
    transition_participants_share_link_edit:
      "\"{{from}}\" ו-\"{{to}}\" באותו קישור — הזזת אחד גוררת את השני, ולכן אי אפשר לשנות או להסיר את המעבר. בטלו את הקישור קודם.",
    transition_layers_not_adjacent:
      "\"{{from}}\" ו-\"{{to}}\" חייבים לגעת כדי להוסיף מעבר.",
    // Ripple delete's four, and the gap's own refusal below. Every one opens
    // with the same words, because these lines are read in two places — the
    // status bar after the fact, and a greyed row's tooltip before it — and the
    // shared opening is what makes the tooltip legible as "this is why the
    // ripple is off". Each says only what to do, to which clip.
    ripple_inside_hole: "אי אפשר לסגור את הרווח: מחקו או הזיזו קודם את {{layer}}.",
    ripple_collision: "אי אפשר לסגור את הרווח: הזיזו קודם את {{blocking}}.",
    ripple_link_straddles: "אי אפשר לסגור את הרווח: בטלו קודם את הקישור {{link}}.",
    ripple_locked_layer: "אי אפשר לסגור את הרווח: בטלו קודם את נעילת {{layer}}.",
    // The span the renderer selected is no longer a gap by the time the actor
    // reads it (docs/features.md#ripple-delete): a clip moved into it, or an
    // edge moved.
    gap_not_found:
      "אי אפשר לסגור את הרווח: הרווח שנבחר ב-{{track}} כבר לא קיים.",
    // How the lines above name a clip (`placedLayer` in
    // `errors/formatCommandError.ts`).
    placed_layer: "\"{{layer}}\" ב-{{track}} ב-{{at}}",
    fps_locked_by_content_one:
      "קצב הפריימים נשאר {{current}} fps — בציר הזמן עדיין יש קליפ {{count}}.",
    fps_locked_by_content_other:
      "קצב הפריימים נשאר {{current}} fps — בציר הזמן עדיין יש {{count}} קליפים.",
    fps_locked_by_content_history:
      "קצב הפריימים נשאר {{current}} fps — בהיסטוריית הביטול עדיין יש קליפים (פתחו את הפרויקט מחדש לניקוי).",
  },
  language: {
    switch_label: "שפה",
  },
  window_controls: {
    minimize: "מזעור",
    maximize: "הגדלה",
    restore: "שחזור",
    close: "סגירה",
  },
  transport: {
    loop: "לולאה",
    speed_now: "מתנגן במהירות {{rate}}×",
    preparing_audio: "מכין שמע…",
    audio_failed: "ניגון השמע נכשל",
    retry_playback: "ניסיון ניגון נוסף",
    retry_playback_hint: "לחצו על ניגון כדי לנסות שוב.",
    cancel_playback: "ביטול ניגון",
    play_pause_hint: "ניגון / השהיה",
    to_start_hint: "קפיצה להתחלה",
    to_end_hint: "קפיצה לסוף",
    timecode_label: "הזמן הנוכחי",
    timecode_edit_hint: "לחצו לעריכה · Enter לקפיצה · Esc לביטול",
    dropped_frames_one:
      "פריים {{count}} נשמט בניגון — הפענוח לא עמד בקצב",
    dropped_frames_other:
      "{{count}} פריימים נשמטו בניגון — הפענוח לא עמד בקצב",
    late_frames_one:
      "פריים {{count}} איחר בניגון — לולאת הרינדור נתקעה",
    late_frames_other:
      "{{count}} פריימים איחרו בניגון — לולאת הרינדור נתקעה",
    dropped_frames_cause: "פריימים שנשמטו (פענוח בפיגור)",
    late_frames_cause: "פריימים באיחור (לולאת הרינדור נתקעה)",
    dropped_late_frames_cause: "נשמטו (פענוח בפיגור) / באיחור (לולאת רינדור נתקעה)",
  },
  export: {
    cancelling: "מבטל ייצוא…",
    action_failed: "הפעולה לא הסתיימה. בדקו את הפרטים הטכניים ונסו שוב.",
    pending_title: "הייצוא דורש תשומת לב",
    phase_prepare: "מכין מדיה…",
    failure_hint: "הייצוא לא הסתיים. בדקו את הפרטים הטכניים, פתרו את הבעיה וייצאו שוב.",
    change_filename: "שינוי שם הקובץ",
    keep_filename: "שמירת השם המקורי",
    new_filename: "שם קובץ חדש",
    filename_hint: "שמרו על סיומת הקובץ. השם החדש חל בניסיון הבא.",
    retry_filename: "שם קובץ לניסיון נוסף (כולל סיומת; ריק שומר את השם הנוכחי)",
    plan_resources: "בודק דרישות ייצוא",
    wait_resources: "ממתין שעיבוד אחר ישחרר משאבים; הייצוא יתחיל אוטומטית",
    wait_memory: "ממתין לזיכרון פנוי; הייצוא יתחיל אוטומטית",
    wait_holder: "ממתין לסיום {{holder}}; הייצוא יתחיל אוטומטית",
    wait_holder_mux: "ממתין לסיום {{holder}}; הקובץ ייכתב אוטומטית",
    wait_resources_mux: "ממתין לסיום עיבוד אחר; הקובץ ייכתב אוטומטית",
    holder_proxy: "יצירת פרוקסי",
    holder_waveform: "יצירת צורת גל",
    holder_thumbnails: "יצירת תמונות ממוזערות",
    holder_shots: "ניתוח שוטים",
    holder_import: "ייבוא מדיה",
    holder_model: "מודל מקומי",
    holder_export: "ייצוא אחר",
    resource_budget: "הייצוא דורש יותר זיכרון עבודה מהיעד הנוכחי, גם עם פחות מאגרים. הגדילו את יעד הזיכרון בהגדרות > ביצועים ונסו שוב. איכות הייצוא לא שונתה.",
    resource_pressure: "הזיכרון הפנוי נמוך. סגרו תוכנות אחרות או המתינו שהזיכרון יתפנה, ונסו שוב.",

    title: "ייצוא",
    phase_encode: "מקודד",
    pill: "ייצוא {{percent}}%",
    pill_rate: "\u2066{{fps}} fps\u2069 · {{speed}}×",
    pill_elapsed: "עברו {{time}}",
    cancel_export: "ביטול ייצוא",
    starting: "מתחיל ייצוא…",
    preparing:
      "מכין מדיה מותאמת עבור {{labels}} — הייצוא יתחיל אוטומטית.",
    preparing_cancel: "ביטול",
    failed_prepare:
      "לא ניתן להכין את {{labels}} לייצוא — ייתכן שהקובץ פגום או לא נתמך. ייבאו אותו שוב ונסו.",
    failed_audio_fx:
      "לא ניתן להחיל את אפקט השמע \"{{effect}}\" על \"{{layer}}\". נסו שוב באפקט של הקליפ או שנו את הגדרותיו, ואז ייצאו.",
    failed_audio_fx_chain:
      "לא ניתן להחיל את אפקטי השמע על \"{{layer}}\". נסו שוב באפקט של הקליפ או שנו את הגדרותיו, ואז ייצאו.",
    failed_motif_unavailable_one:
      "לא יוצא כלום: המוטיב {{motifs}} לא ניתן לרינדור. פתחו הוספה > מוטיבים… כדי לראות למה ולתקן, או הסירו את הקליפים שמשתמשים בו.",
    failed_motif_unavailable_other:
      "לא יוצא כלום: המוטיבים {{motifs}} לא ניתנים לרינדור. פתחו הוספה > מוטיבים… כדי לראות למה ולתקן, או הסירו את הקליפים שמשתמשים בהם.",
    // One Motif in the list above: its id and its status word from Insert > Motifs….
    failed_motif_item: "\"{{motif}}\" ({{status}})",
    list_separator: ",",
    no_video_material:
      "אין וידאו לייצוא: בטווח שנבחר אין קליפים גלויים.",
    no_audio_material:
      "אין שמע לייצוא: בטווח שנבחר אין שמע.",
    renderer_cannot_draw:
      "המחשב הזה מצייר בגיבוי {{renderer}} (בלי WebGPU או WebGL2), שלא יכול לצייר את {{features}} בטווח הייצוא. הייצוא נעצר לפני הקידוד במקום להשמיט אותם. ייצאו במחשב עם האצת GPU תקינה, או הסירו אותם מהטווח.",
    encoder_needs_webgl:
      "במחשב הזה אין WebGL, שנדרש למקודד המקומי, ולהגדרות האלה אין מסלול WebCodecs. הגדירו את מקודד הווידאו לאוטומטי או WebCodecs עם H.264, HEVC או AV1 ב-8 ביט ומצב קצב סיביות.",
    progress_label:
      "{{percent}}% · פריים {{frame}} · {{fps}}fps · {{speed}}x",
    phase_finalize: "מסיים",
    finalize_sink: "מרוקן את המקודד…",
    finalize_audio: "מרנדר שמע…",
    retry_finalize: "ניסיון נוסף לסיים את הייצוא",
    retry_software: "ניסיון נוסף בקידוד תוכנה",
    discard_pending: "ביטול הייצוא",
    retry_hint: "נסו לסיים את הייצוא בלי לקודד מחדש. סגירת הפרויקט או ביטול הייצוא מוחקים את הקבצים הזמניים.",
    finalize_mux: "כותב את קובץ הפלט…",
    complete: "יוצא אל {{path}}",
    failed: "הייצוא נכשל: {{detail}}",
    resource_unavailable: "אין מספיק משאבים לסיום הייצוא. המתינו לסיום משימות אחרות ונסו שוב. אם זה עדיין נכשל, הגדילו את יעד הזיכרון בהגדרות > ביצועים.",
    encoder_stalled: "המקודד הפסיק להגיב, ולכן הייצוא נעצר.",
    encoder_stalled_hint: "ייצאו שוב. אם זה נעצר שוב, הגדירו את מקודד הווידאו ל\"תוכנה\" בלשונית וידאו בהגדרות הייצוא.",
    open_settings: "פתיחת הגדרות",
    technical_details: "פרטים טכניים",
    dismiss: "דחייה",
    play: "ניגון",
    play_hint: "פתיחת הקובץ שיוצא בחלון ניגון.",
    // Named per OS the way Premiere / Resolve label it (see ExportPanel's
    // REVEAL_KEY); Linux has no single file manager to name, and does not
    // select the file (main/openPath.ts), so its label promises less.
    reveal_windows: "הצגה בסייר הקבצים",
    reveal_mac: "הצגה ב-Finder",
    reveal_linux: "הצגה בתיקייה",
    reveal_hint: "פתיחת התיקייה שמכילה את הקובץ.",
    render_play_title: "Blink Editor — רינדור וניגון",
    notify_done_title: "הייצוא הסתיים",
    notify_done_body: "נשמר אל {{path}}",
    notify_failed_title: "הייצוא נכשל",
    notify_failed_body: "{{detail}}",
    // One sentence per export fault kind without a sentence of its own above
    // (shared/exportFault.ts `faultDetail`), shown under Technical details.
    fault: {
      renderer_unavailable: "חלון התוכנה שמרנדר את הייצוא נסגר או לא היה מוכן, ולכן הייצוא נעצר.",
      encoder_failed: "המקודד נכשל בזמן הייצוא.",
      motif_frame_failed: "מוטיב לא הצליח לרנדר פריים בזמן הייצוא.",
      media_unavailable: "{{labels}} חסר או השתנה בדיסק, ולכן לא יוצא כלום. קשרו אותו מחדש או ייבאו שוב, ואז ייצאו.",
      destination_refused: "לא ניתן לשמור את הייצוא ב-{{path}}. בחרו תיקייה אחרת או שם קצר יותר.",
      disk_full: "אין מספיק מקום בדיסק לסיום הייצוא. פנו מקום או ייצאו לדיסק אחר.",
      resource_busy: "עיבוד אחר השתמש בזיכרון שהייצוא הזה צריך.",
      resource_budget: "הייצוא דורש יותר זיכרון עבודה מיעד הזיכרון.",
      export_failed: "הייצוא נכשל מסיבה שהתוכנה לא זיהתה.",
    },
  },
  export_presets: {
    default_badge: "ברירת מחדל",
    set_default: "הגדרה כברירת מחדל",
    is_default: "ברירת מחדל לפרויקטים חדשים",
    empty_short: "אין עדיין תבניות אישיות",
    "preset": "תבנית",
    "builtins": "תבניות מובנות",
    "personal": "התבניות שלי",
    "builtin_match": "לפי הפרויקט",
    "builtin_hd": "720p HD לרוחב",
    builtin_vertical: "לאורך \u20661080×1920\u2069",
    builtin_square: "ריבוע \u20661080×1080\u2069",
    builtin_landscape: "לרוחב \u20661920×1080\u2069",
    "builtin_fullhd": "1080p Full HD לרוחב",
    "builtin_uhd": "4K UHD לרוחב",
    "name": "שם התבנית",
    "save": "שמירה",
    "save_as": "שמירה כתבנית…",
    "rename": "שינוי שם…",
    "delete": "מחיקה",
    "custom": "מותאם אישית",
    "modified_badge": "(שונה)",
    "restore": "שחזור",
    "update": "עדכון תבנית",
    "save_failed": "לא ניתן לשמור את התבנית. בדקו שהשם ייחודי ושהתבנית עדיין קיימת, ונסו שוב.",
    "duplicate_name": "כבר קיימת תבנית בשם הזה.",
    "invalid": "בדקו את הגדרות הייצוא: {{reason}}"
},
  export_dialog: {
    size_custom: "גודל מותאם…",
    size_custom_fields: "רוחב × גובה",
    width: "רוחב",
    height: "גובה",
    framing: "צורה שונה",
    framing_fit: "להתאים (פסים שחורים)",
    framing_fill: "למלא (חיתוך בקצוות)",
    framing_hint: "התצוגה המקדימה מציגה את הקנבס, לא את החיתוך או הפסים.",
    fps_custom: "קצב פריימים מותאם",
    fps_higher_hint: "קצב גבוה משל ציר הזמן משכפל פריימים בווידאו. התנועה לא נעשית חלקה יותר.",
    solo_tracks_one: "ערוץ {{count}} בסולו.",
    solo_tracks_other: "{{count}} ערוצים בסולו.",
    solo_roles_one: "תפקיד שמע {{count}} בסולו.",
    solo_roles_other: "{{count}} תפקידי שמע בסולו.",
    solo_warning: "שמע שהושתק בגלל סולו לא ייכלל בייצוא.",
    clear_solos: "ביטול כל הסולואים",
    file_exists: "כבר קיים קובץ בשם הזה",
    use_available_name: "להשתמש ב-\"{{name}}\"",
    path_check_failed: "לא ניתן לבדוק אם קיים קובץ בשם הזה.",
    check_again: "בדיקה מחדש",
    overwrite_completed: "לדרוס אוטומטית קבצים בשם זהה בייצוא",
    overwrite_save_failed: "לא ניתן לשמור את העדפת הדריסה. נסו שוב.",
    title: "הגדרות ייצוא",
    cat_general: "כללי",
    cat_video: "וידאו",
    cat_audio: "שמע",
    cat_subtitle: "כתוביות",
    subtitle_placeholder: "ייצוא כתוביות יגיע בקרוב.",
    content: "תוכן הייצוא",
    include_video: "לכלול וידאו",
    include_audio: "לכלול שמע",
    content_none: "בחרו לפחות וידאו או שמע לייצוא.",
    video_excluded:
      "וידאו לא נכלל בייצוא. שנו את \"תוכן הייצוא\" בלשונית כללי.",
    audio_excluded:
      "שמע לא נכלל בייצוא. שנו את \"תוכן הייצוא\" בלשונית כללי.",
    resolution: "רזולוציה",
    fps: "קצב פריימים",
    follow_comp: "לפי ציר הזמן",
    codec: "קודק",
    container: "מכולה / Muxer",
    encoder_engine: "מנוע קידוד",
    engine_auto: "אוטומטי",
    engine_native: "מקומי (FFmpeg)",
    engine_webcodecs: "WebCodecs",
    path_native: "מקודד: FFmpeg מקומי (שליטה מלאה, תגי צבע מפורשים)",
    path_webcodecs: "מקודד: WebCodecs (חומרה אם זמינה)",
    // Engine option labels + unavailable reason reuse settings.decode_engine_*
    // so preview and export read identically.
    decode_engine: "מנוע פענוח",
    decode_summary_one:
      "פענוח: מקור {{count}} מהמקור, {{proxy}} מפרוקסי",
    decode_summary_other:
      "פענוח: {{count}} מקורות מהמקור, {{proxy}} מפרוקסי",
    checking_codec: "בודק תמיכה בקודק…",
    codec_unsupported:
      "אי אפשר לקודד {{codec}} במחשב הזה — בחרו קודק אחר.",
    prores_profile: "פרופיל ProRes",
    dnxhr_profile: "פרופיל DNxHR",
    quality: "איכות",
    quality_low: "נמוכה",
    quality_medium: "בינונית",
    quality_high: "גבוהה",
    quality_custom: "מותאם אישית",
    target_bitrate: "קצב סיביות יעד",
    max_bitrate: "קצב סיביות מרבי",
    max_bitrate_unlimited:
      "שיא לא מוגבל — המקודד עלול לקפוץ הרבה מעל היעד בסצנות קשות. הגדירו מקסימום.",
    max_bitrate_below_target:
      "המקסימום חייב להיות לפחות קצב היעד. מתחתיו המקודד מוותר על היעד והקובץ יוצא במקסימום.",
    buffer_size: "גודל מאגר",
    buffer_size_auto:
      "המאגר לפי התקרה (2×). מאגר קטן עוקב אחריה הדוק יותר והאיכות משתנה יותר; מאגר גדול גמיש יותר.",
    cbr_hint:
      "CBR שומר על קצב קבוע, ולכן האיכות משתנה לפי קושי הסצנה.",
    rate_constraints_native_only:
      "קצב מרבי וגודל מאגר דורשים את מקודד FFmpeg המקומי — WebCodecs מאפשר רק קצב יעד.",
    mbps: "Mbps",
    mbit: "Mbit",
    rate_mode: "בקרת קצב",
    rate_vbr: "VBR (משתנה)",
    rate_cbr: "CBR (קבוע)",
    rate_quality: "איכות (CRF)",
    crf: "CRF",
    keyframe_interval: "מרווח פריימי מפתח",
    encoder_accel: "מקודד וידאו",
    encoder_auto: "אוטומטי (עדיפות לחומרה)",
    encoder_software: "תוכנה",
    speed_preset: "תבנית מקודד",
    preset_fast: "מהיר",
    preset_medium: "בינונית",
    preset_slow: "איטי (איכות/גודל מיטביים)",
    location: "מיקום",
    filename: "שם קובץ",
    choose_location: "בחירת תיקיית פלט",
    browse: "עיון…",
    cancel: "ביטול",
    export: "ייצוא",
    range: "טווח",
    range_full: "כל הפרויקט",
    range_marked: "טווח כניסה/יציאה",
    range_marked_none:
      "לא סומנו נקודות כניסה/יציאה. סמנו טווח מסרגל הפעולות המהירות או במקשים I / O.",
    range_custom: "מותאם אישית",
    range_in: "כניסה",
    range_out: "יציאה",
    range_invalid:
      "הטווח ריק או כולו מחוץ לפרויקט. בדקו את נקודות הכניסה והיציאה.",
    audio_codec: "קודק שמע",
    audio_bitrate: "קצב סיביות שמע",
    audio_channels: "ערוצים",
    audio_sample_rate: "קצב דגימה",
    channels_mono: "מונו",
    channels_stereo: "סטריאו",
    bit_depth: "עומק ביטים",
    bit_depth_8: "8 ביט",
    bit_depth_10: "10 ביט (HEVC Main10 / AV1) — ניסיוני",
    bit_depth_hint: "בציר הזמן יש מקורות 10 ביט — פלט 10 ביט שומר על הדיוק שלהם.",
    bit_depth_experimental_warning:
      "ייצוא 10 ביט הוא ניסיוני. התצוגה מוצגת ב-8 ביט, ולכן צבעים וגרדיאנטים עשויים לא להתאים לקובץ הסופי. הוא גם איטי בהרבה מזמן אמת ועלול להיכשל במקורות מסוימים.",
    experimental_title: "ייצוא 10 ביט הוא ניסיוני",
    experimental_body:
      "התכונה עדיין ניסיונית ועלולה להיכשל או להפיק פלט שגוי:",
    experimental_point_preview:
      "התצוגה מוצגת ב-8 ביט/SDR ואין ערובה שתתאים לתוצאת 10 ביט — צבע, גרדיאנטים ו-HDR עשויים להיות שונים.",
    experimental_point_slow:
      "פענוח 10 ביט בתוכנה איטי בהרבה מזמן אמת — פרויקטים ב-4K או ארוכים יכולים להיות איטיים מאוד.",
    experimental_point_reliability:
      "מקורות מסוימים (למשל HEVC Main10) עוברים המרה ועשויים להיות פחות אמינים.",
    experimental_proceed: "לייצא בכל זאת",
    native_unavailable_fallback:
      "מקודד FFmpeg המקומי לא זמין. לייצא במקודד WebCodecs? (רק מצב קצב סיביות; תגי צבע לפי ברירת מחדל.)",
  },
  app_notice: {
    dismiss: "הבנתי",
    keyring_unavailable: {
      title: "אי אפשר לשמור מפתחות API",
      action: "פתיחת הגדרות מפתחות",
      body: "אין מאגר מפתחות במערכת, ולכן אי אפשר לשמור או לקרוא מפתחות API. אפשרו ל-Blink Editor גישה אליו, או ב-Linux התקינו אחד, והפעילו מחדש.",
    },
    native_decode_unavailable: {
      title: "מנוע הפענוח המקומי לא זמין",
      action: "פתיחת הגדרות פענוח",
      body: "רכיב הפענוח המקומי לא נטען, ולכן התצוגה משתמשת רק ב-WebCodecs. התקינו מחדש את התוכנה.",
    },
    agent_skill_unavailable: {
      title: "ה-Skill של הסוכן חסר",
      action: "פתיחת הגדרות סוכן",
      body: "ה-Skill שמלמד סוכן מחובר להפעיל את Blink Editor לא הותקן. התקינו מחדש את התוכנה.",
    },
    agent_skill_stale: {
      title: "ה-Skill של הסוכן לא מעודכן",
      action: "פתיחת הגדרות סוכן",
      body: "Blink Editor לא הצליחה לרענן את ה-Skill, ולכן ההעתק המוצע הוא מגרסה קודמת. סוכן שמשתמש בו עלול לקרוא לכלים שכבר לא קיימים.",
    },
    motif_drafts_left: {
      title: "{{count}} טיוטות מוטיב לא מוצגות",
      action: "פתיחת תיקיית הטיוטות",
      body: "טיוטות מוטיב מגרסה קודמת עדיין ב-{{folder}}. כדי להשתמש באחת, בקשו מסוכן להריץ create_motif עם התיקייה שלה כמקור.",
    },
  },
  // Codec-named optimization reasons, shown in Media Pool badge tooltips.
  import_proxy: {
    checking_one: "בודק את הקליפ…",
    // The {{codec}} of a file whose probe found none.
    codec_unknown: "לא ידוע",
    reason_undecodable: "{{codec}} · אי אפשר לפענח במחשב הזה",
    reason_transcode: "{{codec}} · דורש המרה",
    reason_10bit: "{{codec}} 10 ביט/HDR · דורש ייעול",
    reason_bridged: "{{codec}} · שמיש כבר עכשיו, ייעול הגרירה ברקע",
    failed: "ההכנה נכשלה — ייבאו שוב לניסיון נוסף",
    failed_log: "ייעול \"{{label}}\" נכשל — ייבאו שוב.",
  },
  connect: {
    blurb:
      "חברו סוכן חיצוני לשרת ה-MCP המקומי של Blink Editor כדי שיקרא ויערוך את הפרויקט ישירות.",
    starting: "שרת MCP מתחיל…",
    copy: "העתקת הגדרה",
    copied: "הועתק!",
    copy_prompt: "העתקת הנחיית ההתקנה",
    prompt_copied: "ההנחיה הועתקה!",
    prompt_heading: "תנו לסוכן להגדיר את עצמו",
    prompt_blurb:
      "לסוכנים שתומכים ב-MCP: הדביקו את ההנחיה בצ׳אט, והסוכן יגדיר את החיבור ויעתיק את ה-Skill. הדביקו שוב אחרי כל שדרוג של Blink Editor.",
    manual_heading: "הוכיחו שאתם אנושיים",
    skill_path_heading: "העתק ה-Skill של Blink Editor",
    skill_copy_note:
      "סוכנים קוראים העתק משלהם של התיקייה הזו, שלא מתעדכן לבד: החליפו אותו אחרי כל שדרוג.",
    skill_path_unavailable:
      "אין תיקיית Skill לפתוח — ראו \"תנו לסוכן להגדיר את עצמו\" למעלה.",
    skill_stale:
      "מוצג העתק מהפעלה קודמת, שעשוי להיות ישן מהגרסה הזו.",
    skill_retry: "ניסיון נוסף",
    skill_retrying: "מתקין…",
    skill_fault: {
      not_built:
        "בגרסת הפיתוח הזו עוד לא הוכן Skill. הריצו \"npm run build:skills\" והפעילו מחדש.",
      bundle_missing:
        "לא נשלח Skill עם ההתקנה הזו. התקינו מחדש.",
      incomplete:
        "ה-Skill שנשלח עם Blink Editor לא שלם. התקינו מחדש.",
      copy_failed:
        "לא ניתן לכתוב את ה-Skill לתיקיית המשתמש. בדקו מקום והרשאות והפעילו מחדש.",
    },
    copy_path: "העתקת נתיב",
    browse: "עיון…",
    // The Browse button's tooltip — Windows' own Explorer wording, and true on
    // all three: the file manager comes up on the folder (selected where the
    // platform can — see main/openPath.ts).
    open_location: "פתיחת מיקום הקובץ",
    agent_prompt: [
      "Configure the Blink Editor MCP server for me. Make the configuration change directly; do not just describe the steps.",
      "",
      "Connection details:",
      "- Server name: weftcut",
      "- Transport: streamable HTTP",
      "- URL: {{url}}",
      "- Authorization header: Bearer {{token}}",
      "",
      "Requirements:",
      "- Use your client's official MCP config format and location.",
      "- Inspect the existing configuration first and preserve all other settings and MCP servers.",
      '- Add or update only the MCP server named "weftcut"; do not replace the whole configuration file.',
      "- Keep the bearer token private and do not echo it in your response.",
      "- Validate the resulting configuration syntax. If the client must be restarted, tell me.",
      "- Report which file you changed and whether the configuration is valid.",
    ].join("\n"),
    agent_prompt_stdio: [
      "Configure the Blink Editor MCP server for me. Make the configuration change directly; do not just describe the steps.",
      "",
      "Connection details:",
      "- Server name: weftcut",
      "- Transport: stdio (local command)",
      "- Command: {{command}}",
      "- Args: {{args}}",
      "",
      "Requirements:",
      "- Use your client's official MCP config format and location.",
      "- Inspect the existing configuration first and preserve all other settings and MCP servers.",
      '- Add or update only the MCP server named "weftcut"; do not replace the whole configuration file.',
      "- Keep the command and args exactly as given: the command is a path on this machine. The entry takes no environment variables; drop any that an existing weftcut entry has.",
      "- Validate the resulting configuration syntax. If the client must be restarted, tell me.",
      "- Report which file you changed and whether the configuration is valid.",
    ].join("\n"),
    // The second half of the setup prompt, appended after whichever MCP block
    // applies. It stands on its own so the message still reads when there is no
    // staged Skill folder to hand over and this half is left out.
    agent_prompt_skill: [
      "Then install the Blink Editor Skill — the usage guidance that ships with the app.",
      "",
      '- Copy the folder "{{folder}}" into your own skills directory, keeping the folder name weftcut. For Claude Code that is ~/.claude/skills/weftcut.',
      "- Delete any copy already there first; it belongs to another version of Blink Editor.",
      "- Read the Skill once it is in place, and follow it whenever you work on a Blink Editor project.",
      "- Report where you installed it.",
    ].join("\n"),
    reveal: "הצגת אסימון",
    hide: "הסתרת אסימון",
    refresh: "רענון אסימון",
    refreshing: "מרענן…",
    refresh_hint: "יצירת אסימון חדש ושמירתו",
    refresh_confirm:
      "ליצור אסימון חדש? כל סוכן שמשתמש באסימון הנוכחי יצטרך לעדכן את ההגדרה.",
    token_note:
      "בקשות MCP חייבות לשאת את האסימון, והשרת זמין רק מהמחשב הזה. האסימון נשמר ב-mcp_auth.json — אם דלף, רעננו אותו.",
    snippets_heading: "קטעי הגדרה ללקוחות",
    stdio_note:
      "ההגדרה הזו תקפה לאורך זמן: הפעלות מחדש ושינויי פורט או אסימון לא דורשים עריכה. סוכנים יכולים להתחבר גם כשהתוכנה סגורה ולהפעיל אותה.",
    http_heading: "HTTP ישיר (מתקדם)",
    http_note:
      "מתחבר ישירות לתוכנה שרצה. החיבור נופל כשסוגרים, וההגדרה מתבטלת כשהפורט או האסימון משתנים. אם הלקוח תומך ב-stdio, השתמשו בהגדרה שלמעלה.",
    cli_note: "או הריצו את הפקודה הבאה במסוף",
    copy_command: "העתקת פקודה",
    // Host names come from shared/agentHosts.ts and stay untranslated; only a
    // tab whose label is a common word has an entry here.
    tabs: {
      generic: "כללי",
    },
    paste_into: "הדביקו לתוך {{places}}",
    place_project: "{{path}} של פרויקט",
    place_or: " או",
    hint_facts:
      "פרטי חיבור — ראו בתיעוד הלקוח איך למלא כל ערך.",
    claude_extension_hint:
      "פתחו את הקובץ ב-Claude Desktop והתקינו. Blink Editor כותבת אותו למחשב הזה.",
    claude_extension_file: "תוסף Claude Desktop",
    open_in_claude: "פתיחה ב-Claude Desktop",
    claude_extension_pasted:
      "אם הדבקתם בעבר רשומת weftcut ב-claude_desktop_config.json, הסירו אותה: היא רצה במקום התוסף.",
    http_extension:
      "{{host}} מתחבר דרך התוסף שלמעלה, שמריץ את הקובץ.",
    dsh_plugin_hint:
      "הוסיפו את התיקייה ב-DeepSeek Harness 0.2.2-rc.5 ומעלה: Plugins → Add plugin. Blink Editor שומרת אותה מעודכנת. אחרי שהתוסף מופיע, הסירו רשומות weftcut ישנות מ-cordis.patch.yml.",
    http_plugin:
      "{{host}} מתחבר דרך התוסף שלמעלה, שמריץ את הקובץ.",
  },
  settings: {
    color_theme: "צבעי התצוגה",
    color_theme_hint: "משנה רק את צבעי התוכנה, לא את הסרטון המיוצא.",
    color_themes: {
      studio: "סטודיו (כהה וניטרלי)",
      glass: "זכוכית בהירה",
      "glass-dark": "זכוכית כהה",
      classic: "קלאסי (שנהב, נייבי וזהב)",
      cream: "קרם",
      modern: "מודרני",
      tech: "טכנולוגי",
      soft: "רך",
      nature: "טבעי",
      dark: "כהה (המקורי)",
    },
    auto_install_updates_on_quit: "להתקין עדכונים אוטומטית בסגירה",
    auto_install_updates_on_quit_hint: "כשפעיל, עדכונים יורדים ברקע ומותקנים ביציאה. כשכבוי, יורדים רק כשבוחרים \"הורדה והתקנה\".",
    auto_install_updates_on_quit_hint_mac: "כשפעיל, עדכונים יורדים ברקע ומותקנים ביציאה. כשכבוי, יורדים רק כשבוחרים \"הורדה והתקנה\". עדכון שכבר ירד עדיין יותקן בסגירה.",
    layout_theme: "ערכת פריסה",
    layout_theme_hint: "גדלי טקסט וחלונות מוכנים מראש. פריסות מרווחות נותנות יותר רוחב וטקסט מעט גדול יותר.",
    layout_theme_recommended: "מומלץ",
    layout_theme_recommended_detail: "מתאים למסך הזה: \u2066{{width}}×{{height}}\u2069 בקנה מידה {{scale}}%",
    layout_themes: {
      '1080p-standard': "1080p · רגילה",
      '1080p-wide': "1080p · מרווחת",
      '2k-standard': "2K (1440p) · רגילה",
      '2k-wide': "2K (1440p) · מרווחת",
      '4k-standard': "4K · רגילה",
      '4k-wide': "4K · מרווחת",
    },
    default_text_font: "גופן טקסט ברירת מחדל",
    default_text_font_hint: "גופן ברירת המחדל לטקסט. התקינו גופנים במערכת ההפעלה והפעילו מחדש את Blink Editor כדי לעדכן.",
    heading: "הגדרות",
    cat_general: "כללי",
    cat_project: "פרויקט",
    cat_keyboard: "מקלדת",
    cat_speech: "תמלול",
    cat_vlm: "הבנת וידאו",
    // The Rust refusals name this tab: "Settings → Voiceover".
    cat_voiceover: "קריינות",
    cat_recording: "הקלטה",
    cat_agent: "סוכן",
    project_scope_blurb:
      "ההגדרות בדף הזה חלות רק על הפרויקט הנוכחי ונשמרות איתו.",
    preferences_heading: "בסיסי",
    reopen_on_launch: "פתיחה אוטומטית של הפרויקט האחרון",
    reopen_on_launch_hint:
      "כשפעיל, התוכנה מדלגת על מסך הפתיחה ופותחת את הפרויקט האחרון.",
    canvas_heading: "קנבס",
    canvas_blurb:
      "גודל העריכה והתצוגה של הפרויקט וקצב הפריימים.",
    canvas_lock: "נעילת הגדרות הקנבס",
    canvas_lock_hint:
      "הגדרות הקנבס הן הגדרות פרויקט ולא עריכות — אי אפשר לבטל אותן.",
    canvas_resolution: "רזולוציה",
    canvas_resolution_custom: "מותאם אישית",
    canvas_custom_size: "גודל מותאם",
    canvas_width: "רוחב",
    canvas_height: "גובה",
    canvas_apply: "החלה",
    canvas_fps: "קצב פריימים",
    canvas_fps_hint:
      "אפשר לשנות קצב פריימים רק בפרויקט שציר הזמן שלו מעולם לא הכיל תוכן.",
    duration_heading: "משך",
    duration_blurb:
      "ברירת המחדל: המשך לפי הפריים הגלוי האחרון. אפשר להאריך לזמן קבוע ארוך מהתוכן.",
    pin_composition_duration: "הארכת המשך",
    pin_composition_duration_hint:
      "מחזיק את הערך שלמטה. אפשר להגדיר רק ≥ {{floor}} (סוף התוכן).",
    composition_duration_label: "משך",
    composition_duration_below_floor: "חייב להיות ≥ {{floor}} (סוף התוכן).",
    duration_wall_clock:
      "הקצב הזה אינו drop-frame: {{tc}} הוא {{wall}} בזמן אמת.",
    content_end_wall_clock: "סוף התוכן {{tc}} הוא {{wall}}.",
    timeline_heading: "ציר זמן",
    timeline_wheel_axis: "גלגלת העכבר גוללת",
    timeline_wheel_axis_horizontal: "לאורך הזמן (אופקית)",
    timeline_wheel_axis_vertical: "בין הערוצים (אנכית)",
    timeline_wheel_axis_hint:
      "Shift+גלגלת תמיד גוללת את הציר השני. Ctrl+גלגלת ו-Alt+גלגלת מקרבים.",
    auto_delete_empty_tracks: "מחיקה אוטומטית של ערוצים ריקים",
    auto_delete_empty_tracks_hint:
      "מסיר ערוץ כשהקליפ האחרון שלו הוזז או נמחק. כבו כדי לשמור ערוצים ריקים; ערוצים שמורים ונעולים תמיד נשארים. חל על כל הפרויקטים.",
    tail_snap_enabled: "הצמדת קליפים",
    tail_snap_enabled_hint:
      "הצמדה לקצוות של קליפים סמוכים או לראש הניגון בזמן גרירה או קיצוץ. החזיקו {{mod}} לעקיפה.",
    tail_snap_strength: "עוצמת הצמדה",
    tail_snap_strength_hint:
      "נמדדת בפיקסלים על המסך.",
    playback_heading: "ניגון",
    prefer_proxies: "העדפת פרוקסי בתצוגה מקדימה",
    prefer_proxies_hint:
      "מציג פרוקסי קל ב-720p לקליפים שיש להם, לגרירה חלקה יותר. הייצוא משתמש במקור.",
    // Settings > Project > Fonts (settings/ProjectFontsSection.tsx).
    fonts_heading: "גופנים",
    fonts_blurb: "גופנים בשימוש מועתקים לתיקיית Fonts/ של הפרויקט, כך שהוא נראה זהה במחשבים אחרים.",
    fonts_licence: "בדקו את רישיונות הגופנים לפני שיתוף תיקיית הפרויקט.",
    fonts_copied_one: "משפחת גופנים {{count}} הועתקה · {{size}}",
    fonts_copied_other: "{{count}} משפחות גופנים הועתקו · {{size}}",
    fonts_none: "עוד לא הועתקו גופנים",
    fonts_show: "הצגה בתיקייה",
    fonts_excluded: "גופנים מוחרגים",
    fonts_allow: "לאפשר העתקה",
    fonts_add_exclusion: "הוספת החרגה",
    fonts_add_placeholder: "בחרו משפחת גופנים",
    // `count` is `files`, passed again for the plural.
    fonts_option_one: "{{family}} · קובץ {{files}} · {{size}}",
    fonts_option_other: "{{family}} · {{files}} קבצים · {{size}}",
    decode_unsupported_generate_proxy: "יצירת פרוקסי",
    keybindings_blurb:
      "רק פקודות עם פוקוס נפרד יכולות לחלוק קיצור.",
    placeholder_set: "החלפת מקש…",
    placeholder_unset: "הדביקו מפתח API",
    speech_blurb:
      "הפיכת דיבור בשמע ובווידאו לטקסט לכתוביות ולחיפוש. תומך במודלים מקומיים ובשירותים מקוונים.",
    speech_binary: "קובץ הרצה",
    speech_model: "מודל",
    speech_tokens: "Tokens",
    speech_device: "התקן",
    speech_threads: "תהליכונים",
    speech_browse: "עיון…",
    vlm_blurb:
      "תיאור פריימים של וידאו כדי לעזור ל-AI להבין ולחפש במדיה. תומך במודלים מקומיים ובשירותים מקוונים.",
    voiceover_blurb:
      "הקראת תסריט כקליפ קריינות, בשירות המקוון שתבחרו כאן.",
    // Named for what it controls rather than for the wire field (`fps`): what a
    // user is choosing is how closely the model looks — so the unit has to ride
    // in the row, beside the number, or nothing on screen says what the count
    // counts.
    vlm_sampling: "דגימה",
    vlm_sampling_unit: "fps",
    vlm_sampling_hint:
      "פריימים לשנייה שנדגמים מהקליפ — יותר הוא מדויק ואיטי יותר.",
    vlm_focus: "מיקוד",
    vlm_focus_general: "סצנה כללית",
    vlm_focus_shot_type: "סוג שוט ומצלמה",
    vlm_focus_hint:
      "לאן נוטים התגים. הטקסט מתאר את הסצנה בכל מקרה.",
    // Worded by VIEW rather than by the two controls beside it: the engine, the
    // model and the interface language key the same cache, and naming only these
    // two would leave a language switch looking like lost data.
    vlm_view_note:
      "התיאורים נשמרים במטמון לפי מנוע, מודל, דגימה, מיקוד ושפת ממשק. שינוי עובר לתצוגה אחרת ושומר את הקיימת.",
    vlm_mmproj: "מקרן (Projector)",
    vlm_endpoint_url: "URL",
    vlm_endpoint_model: "מודל",
    content_whisper_runtime: "מנוע whisper.cpp ‏(v1.9.1)",
    content_whisper_model_ivrit_turbo: "מודל עברית: ivrit.ai Whisper Turbo",
    content_whisper_model_base: "מודל Whisper Base (רב-לשוני)",
    content_funasr_runtime: "מנוע sherpa-onnx ‏(v1.13.4)",
    content_funasr_model_paraformer: "מודל Paraformer-zh (סינית)",
    content_llama_mtmd_runtime: "מנוע llama.cpp ‏(b10103, Vulkan)",
    content_qwen3vl_model: "מודל Qwen3-VL 4B ‏(Q4_K_M)",
    content_qwen3vl_mmproj: "מקרן ראייה Qwen3-VL ‏(F16)",
    content_prereq_msvc14:
      "דורש Microsoft Visual C++ 2015–2022 x64 (בדרך כלל כבר מותקן).",
    build_quick_proxies_on_import: "בניית פרוקסי 720p בייבוא",
    build_quick_proxies_on_import_hint:
      "כבו אם המחשב מנגן את המקור חלק: קליפ שמיוצא מהמקור יקבל פרוקסי 720p רק כש\"העדפת פרוקסי\" פעילה או כשמקור התצוגה שלו הוא פרוקסי. חל על כל הפרויקטים.",
    prebake_motifs: "אפיית כל תוכן המוטיבים מראש",
    prebake_motifs_hint:
      "אופה ברקע כל פריים של מוטיב שבשימוש בציר הזמן.",
    preview_heading: "תצוגה מקדימה",
    preview_snap_enabled: "הצמדה בקנבס",
    preview_snap_enabled_hint:
      "יישור קליפים לפריים, לקליפים אחרים ולקווי הרשת בזמן הזזה או שינוי גודל בתצוגה. החזיקו {{mod}} לעקיפה.",
    preview_snap_strength: "עוצמת הצמדה",
    preview_snap_strength_hint:
      "נמדדת בפיקסלים על המסך.",
    grid_opacity: "נראות הרשת",
    decode_engine: "מנוע פענוח",
    decode_engine_auto: "אוטומטי",
    decode_engine_auto_desc: "בוחר את המנוע הטוב ביותר לכל קליפ",
    decode_engine_ffmpeg: "רגיל",
    decode_engine_ffmpeg_tag: "ffmpeg",
    decode_engine_ffmpeg_desc: "מפענח כל פורמט, צבעים מדויקים",
    decode_engine_webcodecs: "קל",
    decode_engine_webcodecs_tag: "webcodecs",
    decode_engine_webcodecs_desc: "חסכוני יותר; תומך בפחות פורמטים; צבעים עשויים לסטות מעט",
    decode_engine_unavailable: "המנוע הרגיל לא זמין: {{reason}}",
    decode_engine_unavailable_suffix: "לא זמין",
    playback_resolution: "רזולוציית ניגון",
    playback_resolution_full: "מלאה",
    playback_resolution_half: "1/2",
    playback_resolution_quarter: "1/4",
    playback_resolution_smooth: "חלק",
    playback_resolution_sharp: "חד",
    playback_resolution_export_note: "הייצוא תמיד מרנדר ברזולוציה מלאה.",
    decode_unsupported_title: "פורמט לא נתמך",
    decode_unsupported_body:
      "המנוע הקל לא מפענח את הקליפ הזה. עברו למנוע הרגיל כדי לנגן.",
    decode_unsupported_switch: "מעבר לרגיל",
    decode_unsupported_body_no_component:
      "המנוע הקל לא תומך בפורמט, והמנוע הרגיל לא מותקן.",
    data_location_heading: "מיקום הנתונים",
    data_location_blurb:
      "כאן Blink Editor שומרת קבצים גדולים: מוטיבים, מטמונים ונכסים שהורדו.",
    data_location_current_label: "התיקייה הנוכחית",
    data_location_fallback:
      "חלופה — התיקייה שבחרתם לא זמינה, ולכן משתמשים בברירת המחדל.",
    data_location_change: "שינוי…",
    data_location_open_folder: "פתיחת תיקייה",
    data_location_working: "מכין…",
    data_location_phase_copy: "מעתיק קבצים…",
    data_location_phase_verify: "מאמת…",
    data_location_phase_done: "מסיים…",
    data_location_progress_count: "{{copied}} / {{total}} קבצים",
    data_location_success_copy:
      "הנתונים הועתקו אל {{path}}. הפעילו מחדש כדי להשתמש במיקום החדש.",
    data_location_success_adopt:
      "Blink Editor תשתמש בתיקיית הנתונים הקיימת ב-{{path}}. הפעילו מחדש.",
    data_location_restart: "הפעלה מחדש להחלה",
    data_location_error:
      "לא ניתן לשנות את תיקיית הנתונים: {{message}} הנתונים לא השתנו.",
    data_location_cleanup_title: "למחוק את ההעתק הישן?",
    data_location_cleanup_body:
      "Blink Editor פועלת מהמיקום החדש. ההעתק ב-{{path}} כבר לא בשימוש — מחקו לפינוי מקום, או שמרו כגיבוי.",
    data_location_cleanup_keep: "שמירה",
    data_location_cleanup_delete: "מחיקת ההעתק הישן",
    data_location_cleanup_deleting: "מוחק…",
  },
  keybindings: {
    find_key: "חיפוש לפי מקש",
    empty: "אין קיצורים תואמים.",
    stop_recording: "עצירת ההקלטה",
    system: "בכל המערכת",
    application: "בתוכנה",
    scope_all: "הכול",
    scope_filter_label: "סינון קיצורים לפי היקף",
    search: "חיפוש פעולות או קיצורים",
    system_invalid: "השתמשו במקש F או במקש נתמך עם Ctrl,‏ Command או Alt.",
    add: "+ הוספה",
    remove_hint: "הסרת הקיצור",
    reset: "איפוס",
    reset_all: "שחזור כל ברירות המחדל",
    replace_confirm: "זה יחליף את כל הקיצורים המותאמים. להמשיך?",
    export: "ייצוא…",
    import: "ייבוא…",
    presets: "תבניות",
    export_title: "ייצוא קיצורי מקלדת",
    import_title: "ייבוא קיצורי מקלדת",
    press_a_key: "לחצו על מקש…",
    conflict:
      "כבר משויך ל-{{action}} — הסירו אותו קודם.",
    reset_blocked:
      "אי אפשר לאפס: {{chord}} משויך ל-{{action}}. הסירו אותו קודם.",
  },
  shortcuts_sheet: {
    title: "קיצורי מקלדת",
    customize: "התאמה אישית…",
    modifiers_label: "מקשי שינוי",
    no_modifier: "בסיס",
    search: "סינון פעולות או מקשים",
    keyboard_label: "מפת מקלדת אינטראקטיבית",
    press_hint: "לחצו על מקש כדי לראות את הפקודות שלו. החזיקו מקשי שינוי לתצוגת שילובים.",
    selected_key: "פקודות של {{key}}",
    clear_selection: "ניקוי",
    legend_bound: "משויך",
    unbound_combo: "אין קיצור לשילוב הזה.",
    other_combos: "שילובים נוספים עם המקש",
    empty_layer: "אין קיצורים עם מקשי השינוי האלה.",
  },
  colorpick: {
    pick: "בחירת צבע",
    area: "רוויה ובהירות",
    area_value: "רוויה {{saturation}}%, בהירות {{brightness}}%",
    hue: "גוון",
    hex: "צבע Hex",
    red: "אדום",
    green: "ירוק",
    blue: "כחול",
    saturation: "רוויה",
    lightness: "בהירות",
    opacity: "אטימות",
    switch_input: "החלפת פורמט קלט ({{mode}})",
    hint_cancel: "Esc — ביטול",
    hint_screen: "S — דגימה מהמסך",
    screen_hint: "מסך קפוא · לחצו או Enter לבחירה · חצים לכוונון · Esc לביטול",
    error_unsupported: "דגימה מהמסך לא זמינה כאן. אפשר לדגום בתוך העורך.",
    error_permission: "אשרו הקלטת מסך בהגדרות המערכת כדי לדגום מחוץ לעורך.",
    error_capture: "לא ניתן לצלם את המסך. נסו שוב או דגמו בתוך העורך.",
    error_effect_input: "אין צבע זמין בקליפ בראש הניגון. עברו לפריים גלוי, או לחצו S לדגימה מהמסך.",
    error_timeout: "דגימת המסך לקחה יותר מדי זמן. נסו שוב או דגמו בעורך.",
  },
  effects: {
    mask_rectangle: {
      name: "מסכת מלבן",
      desc: "משאיר מלבן מהתמונה, עם פינות מעוגלות וקצה רך",
      params: {
        x: "מרכז X",
        y: "מרכז Y",
        width: "רוחב",
        height: "גובה",
        rotation: "סיבוב",
        radius: "רדיוס פינות",
        feather: "ריכוך קצה",
        invert: "היפוך מסכה",
      },
    },
    mask_ellipse: {
      name: "מסכת אליפסה",
      desc: "משאיר אליפסה מהתמונה",
      params: {
        x: "מרכז X",
        y: "מרכז Y",
        width: "רוחב",
        height: "גובה",
        rotation: "סיבוב",
        feather: "ריכוך קצה",
        invert: "היפוך מסכה",
      },
    },
    mask_linear: {
      name: "מסכה ליניארית",
      desc: "משאיר צד אחד של קו",
      params: {
        x: "מרכז X",
        y: "מרכז Y",
        rotation: "סיבוב",
        feather: "ריכוך קצה",
        invert: "היפוך מסכה",
      },
    },
    heading: "אפקטים",
    empty: "בחרו קליפ כדי לערוך את האפקטים שלו.",
    add: "הוספת אפקט",
    empty_chain: "אין עדיין אפקטים על הקליפ.",
    order_hint: "מוחלים מלמעלה למטה.",
    drag_hint: "גרירה לשינוי סדר",
    collapse: "כיווץ {{name}}",
    expand: "הרחבת {{name}}",
    enable: "הפעלה/כיבוי {{name}}",
    more: "פעולות נוספות עבור {{name}}",
    move_up: "למעלה",
    move_down: "למטה",
    reset_params: "איפוס פרמטרים",
    remove: "הסרת {{name}}",
    key_color: "צבע מפתח",
    search_placeholder: "חיפוש אפקטים…",
    search_clear: "ניקוי חיפוש",
    no_results: "אין אפקט תואם.",
    category: {
      mask: "מסכה",
      blur: "טשטוש",
      keying: "מסך ירוק",
      color: "צבע",
      stylize: "סגנון",
      audio: "שמע",
    },
    audio: {
      select_region: "בחירת אזור",
      select_region_too_short: "הקליפ קצר מהאזור המינימלי שהמסנן יכול לדגום.",
      source_in: "כניסת מקור",
      source_out: "יציאת מקור",
      region_needed: "גררו על הקליפ אזור שיש בו רק רעש לדגימה.",
      region_too_short: "אזור הדגימה קצר מדי ללמידת פרופיל רעש.",
      region_offscreen: "אזור הדגימה מחוץ לחלק של המדיה שהקליפ מנגן.",
      status: {
        pending: "מעבד…",
        failed_conform:
          "לא ניתן לקרוא את שמע הקליפ — ייתכן שהקובץ חסר, פגום או לא נתמך.",
        failed_bake:
          "לא ניתן להחיל את האפקט. נסו שוב או שנו הגדרות.",
        retry: "ניסיון נוסף",
      },
    },
    audio_denoise: {
      name: "הפחתת רעש",
      desc: "הסרת רעש רקע קבוע",
      params: {
        strength: "עוצמה",
        margin: "רגישות",
        profile_in_us: "תחילת אזור הדגימה",
        profile_out_us: "סוף אזור הדגימה",
      },
    },
    blur: {
      name: "טשטוש",
      desc: "טשטוש גאוסיאני",
      params: { strength: "עוצמה" },
    },
    chromakey: {
      name: "מסך ירוק (Chroma Key)",
      desc: "הסרת מסך ירוק/כחול",
      params: {
        keyR: "מפתח אדום",
        keyG: "מפתח ירוק",
        keyB: "מפתח כחול",
        balance: "איזון מסך",
        clipBlack: "קיטום שחור",
        clipWhite: "קיטום לבן",
        despill: "הסרת זליגת צבע",
        feather: "ריכוך קצה",
        shrink: "כיווץ",
        viewMatte: "הצגת המטה",
      },
    },
    brightness: {
      name: "בהירות",
      desc: "הגברת חשיפה — שחור נשאר שחור",
      params: { amount: "כמות" },
    },
    contrast: {
      name: "ניגודיות",
      desc: "חידוד סביב אפור אמצעי",
      params: { amount: "כמות" },
    },
    gamma: {
      name: "גמא",
      desc: "הבהרה או העמקה של גווני ביניים — שחור ולבן נשארים",
      params: { amount: "כמות" },
    },
    highlights: {
      name: "אזורים בהירים",
      desc: "כוונון גוונים בהירים במעבר רך, תוך הגנה על כהים",
      params: { amount: "כמות" },
    },
    saturation: {
      name: "רוויה",
      desc: "עוצמת צבע, עד אפור",
      params: { amount: "כמות" },
    },
    temperature: {
      name: "טמפרטורה",
      desc: "איזון לבן, חם או קר יותר",
      params: { amount: "כמות" },
    },
    tint: {
      name: "גוון (Tint)",
      desc: "איזון לבן, לכיוון מג׳נטה או ירוק",
      params: { amount: "כמות" },
    },
    sharpen: {
      name: "חידוד",
      desc: "חידוד חומר רך או מוקטן",
      params: { amount: "כמות" },
    },
  },
  paste_attributes: {
    title: "העתקת מאפיינים",
    copy: "העתקה מהקליפ הזה",
    copied: "הועתק מ-{{name}}",
    paste: "הדבקה ל-{{count}} שנבחרו",
    pick: "בחרו קליפים אחרים להדבקה",
    transform: "מיקום, גודל, סיבוב",
    crop: "חיתוך מסגרת",
    opacity: "אטימות",
    effects: "אפקטים ומסכות",
    color: "צבע",
    speed: "מהירות",
    volume: "עוצמה ופיידים",
  },
  clip_tools: {
    add_mask: "הוספת מסכה",
    mask_rectangle: "מלבן",
    mask_ellipse: "אליפסה",
    mask_linear: "ליניארי",
    mask_adjust: "כוונון",
    mask_remove: "הסרה",
    audio: "שמע",
    extract: "חילוץ",
    extract_hint: "העברת הצליל לקליפ משלו בערוץ חדש",
    mute: "השתקה",
    volume: "עוצמה…",
    volume_hint: "בחירת הצליל כדי לקבוע עוצמה",
    save_audio: "שמירת השמע בשם",
    title: "כלי קליפ",
    freeze: "הקפאת פריים",
    freeze_duration: "אורך ההקפאה",
    freeze_insert: "הוספה",
    freeze_insert_hint: "חיתוך בראש הניגון ודחיפת הקליפים שאחריו",
    cut_to_beat: "חיתוך לפי הקצב",
    beat_interval: "לחתוך כל",
    beat_sensitivity: "רגישות",
    beat_sensitivity_hint: "ב-100 חותכים בכל פעימה כזו. בערך נמוך יותר חותכים רק במקום שבו יש מכה חזקה במוזיקה.",
    cut_to_beat_busy: "מנתח את המוזיקה…",
    beats_one: "{{count}} פעימה",
    beats_other: "{{count}} פעימות",
    cut_to_beat_done_one: "{{count}} קליפ נחתך לפי הקצב.",
    cut_to_beat_done_other: "{{count}} קליפים נחתכו לפי הקצב.",
    cut_to_beat_off_one: "{{count}} מהם קצר מדי כדי להגיע לפעימה.",
    cut_to_beat_off_other: "{{count}} מהם קצרים מדי כדי להגיע לפעימה.",
    freeze_overlay: "מעל",
    freeze_overlay_hint: "הנחת הפריים הקפוא בערוץ שמעל בלי להזיז כלום",
    reverse: "ניגון לאחור",
    reverse_hint: "יוצר העתק הפוך של הקליפ. קובץ המקור לא משתנה.",
    play_backward: "לנגן לאחור",
    play_forward: "לנגן קדימה",
    reverse_mute: "השתקת הצליל",
    reversing: "הופך… {{percent}}%",
    reverse_cancel: "ביטול",
  },
  inspector_tabs: {
    text: "טקסט",
    video: "וידאו",
    audio: "שמע",
    speed: "מהירות",
    animation: "אנימציה",
    adjust: "התאמה",
    details: "זמן",
  },
  adjust: {
    brightness: "בהירות",
    contrast: "ניגודיות",
    saturation: "רוויה",
    temperature: "חום הצבע",
    tint: "גוון",
    highlights: "אזורים בהירים",
    gamma: "גמא",
    sharpen: "חדות",
    reset: "איפוס ההתאמות",
  },
  property_panel: {
    slide_x: "אופקי",
    slide_y: "אנכי",
    slide_scale: "גודל",
    slide_rotation: "סיבוב",
    no_linked_sound: "לקטע הזה אין קול מחובר.",
    // Spatial progress is a scalar track, displayed as a percentage.
    path_progress: "התקדמות במסלול (%)",
    heading: "מאפיינים",
    empty: "בחרו קליפ כדי לערוך את המאפיינים שלו.",
    envelope: "קליפ",
    timing: "תזמון",
    flag_enabled: "מופעל",
    source_media: "מקור: {{name}}",
    flag_disabled: "הושבת",
    flag_locked: "ננעל",
    flag_unlocked: "שוחרר",
    track_locked_hint: "הערוץ נעול. בטלו את הנעילה כדי לערוך תזמון.",
    appearance: "מראה",
    effects: "אפקטים",
    flip: "היפוך",
    framing: "מסגור",
    framing_fit: "התאמה",
    framing_fill: "מילוי",
    framing_center: "מרכוז",
    framing_rotate_90: "סיבוב 90°",
    framing_reset: "איפוס",
    horizontal: "אופקי",
    vertical: "אנכי",
    fades: "פייד כניסה ויציאה",
    // A Motif `media` prop: pick a pool image, or a video and the frame to take.
    motif_media_none: "אין תמונה",
    motif_media_frame_at: "פריים ב-(שנ׳)",
    text_layout: "תיבת טקסט ומרווחים",
    text_animation: "אנימציה",
    text_intro: "כניסה",
    text_outro: "יציאה",
    text_anim_seconds: "משך (שניות)",
    text_anim_easing: "עקומת תנועה",
    text_anim_none: "ללא",
    text_anim_FadeIn: "פייד פנימה",
    text_anim_SlideUp: "החלקה למעלה",
    text_anim_SlideDown: "החלקה למטה",
    text_anim_Typewriter: "מכונת כתיבה",
    text_anim_Pop: "קפיצה",
    text_anim_ScaleIn: "גדילה פנימה",
    text_anim_BlurIn: "מטושטש לחד",
    text_anim_WordReveal: "מילה אחר מילה",
    text_anim_SlideLeft: "החלקה שמאלה",
    text_anim_SlideRight: "החלקה ימינה",
    text_anim_ZoomOut: "התרחקות",
    text_anim_Bounce: "קפיצה",
    text_anim_SpinIn: "כניסה בסיבוב",
    text_anim_ScaleOut: "התכווצות",
    text_anim_BlurOut: "טשטוש ביציאה",
    text_anim_FadeOut: "פייד החוצה",
    text_ease_default: "ברירת מחדל",
    text_ease_Linear: "קצב אחיד",
    text_ease_EaseIn: "האצה",
    text_ease_EaseOut: "האטה",
    text_ease_EaseInOut: "האצה והאטה",
    text_ease_Back: "חריגה וחזרה",
    text_outline: "קו מתאר",
    advanced: "מתקדם",
    label: "תווית",
    enabled: "מופעל",
    t_start: "התחלה",
    t_start_hint: "הזזת הקליפ תוך שמירה על המשך.",
    t_end: "סיום",
    kind: "סוג",
    link_none: "לא מקושר",
    link_of_one: "קישור של קליפ {{count}}",
    link_of_other: "קישור של {{count}} קליפים",
    // The Group section: the composition's own name, its frame size and length
    // (both read-only here — a Group's size is copied at pre-compose), and the
    // two navigation/structure buttons.
    group: "קבוצה",
    group_name: "שם",
    group_size: "גודל קבוצה",
    group_refs: "הפניות",
    group_open: "פתיחת קבוצה",
    group_ungroup: "פירוק קבוצה",
    // The media branch: what an imported file IS. Read-only — the pool's
    // context menu stays the one place its preview source is chosen.
    media_resolution: "רזולוציה",
    media_size: "גודל קובץ",
    media_location: "מיקום",
    media_decode: "פענוח",
    media_codec: "קודק",
    media_pix_fmt: "פורמט פיקסל",
    media_color: "צבע",
    media_route_bypass: "מקור",
    media_route_direct_export: "מקור, פרוקסי לתצוגה",
    media_route_proxied: "פרוקסי",
    media_route_native_sw: "פענוח תוכנה מקומי",
    media_proxy_ready: "פרוקסי מוכן",
    media_proxy_pending: "פרוקסי בהמתנה",
    media_usage: "בשימוש ב-",
    media_unused: "לא בשימוש באף ציר זמן.",
    media_usage_go: "מעבר לקליפ",
    locked: "ננעל",
    duration: "משך",
    multi_primary: "{{count}} קליפים נבחרו; עורכים אחד מהם.",
    text: "טקסט",
    content: "תוכן",
    font_family: "משפחת גופנים",
    font_missing: "{{family}} {{style}} חסר; מוצג {{fallback}} במקומו.",
    font_missing_motif: "{{family}} חסר; מוצג {{fallback}} במקומו.",
    font_missing_motif_default: "{{family}} חסר; מוצג גופן ברירת המחדל.",
    font_size_px: "גודל גופן (px)",
    text_reduced: "הוקטן אוטומטית ל-{{px}} px",
    text_overflowing: "גולש — נעצר ב-{{px}} px",
    text_box_mode: "תיבה",
    text_box_mode_auto_width: "רוחב אוטומטי",
    text_box_mode_auto_height: "גובה אוטומטי",
    text_box_mode_fixed: "קבוע",
    text_box_unmeasured:
      "נדרש גודל הקליפ המרונדר. הזיזו את ראש הניגון מעליו, או גררו ידית תיבה בתצוגה.",
    text_box_w: "רוחב תיבה",
    text_box_h: "גובה תיבה",
    text_box_h_hint:
      "גובה הופך גלישה להתאמה בהקטנה: הטקסט קטן עד שייכנס, עד 8 px.",
    align: "יישור אופקי",
    align_left: "שמאלה",
    align_center: "מרכוז",
    align_right: "ימינה",
    valign: "יישור אנכי",
    valign_top: "למעלה",
    valign_middle: "אמצע",
    valign_bottom: "למטה",
    line_height: "גובה שורה (px)",
    line_height_hint: "0 = אוטומטי — לפי מדדי הגופן.",
    letter_spacing: "ריווח אותיות (px)",
    // Width 0 is how the outline is removed; the colour row leaves with it.
    outline_width: "קו מתאר (px)",
    outline_width_hint: "0 = בלי קו מתאר.",
    outline_color: "צבע קו מתאר",
    color: "צבע",
    // `position` / `anchor` caption a MERGED axis row; `x` / `y` / `anchor_x`
    // / `anchor_y` stay as the per-axis accessible names inside it.
    position: "מיקום",
    x: "X",
    y: "Y",
    opacity: "אטימות",
    media: "מדיה",
    audio: "שמע",
    scale_x: "קנה מידה X",
    scale_y: "קנה מידה Y",
    scale: "קנה מידה",
    scale_link: "קישור קנה מידה X/Y (אחיד)",
    scale_unlink: "ביטול קישור קנה מידה X/Y",
    rotation: "סיבוב (°)",
    anchor: "עוגן",
    anchor_x: "עוגן X",
    anchor_y: "עוגן Y",
    speed: "מהירות",
    fade_in: "פייד כניסה",
    fade_out: "פייד יציאה",
    fade_in_duration: "משך פייד כניסה",
    fade_out_duration: "משך פייד יציאה",
    flip_h: "היפוך אופקי",
    flip_v: "היפוך אנכי",
    width: "רוחב",
    height: "גובה",
    gain_db: "הגבר (dB)",
    pan: "פאן",
    role: "תפקיד",
    transform: "טרנספורמציה",
    // The Pauses section, between the kind's own sections and Advanced.
    pauses: "הפסקות",
    props: "מאפיינים",
    unknown_motif: "טוען מוטיב…",
    motif_review_trust: "לתת אמון בפרויקט הזה…",
    bake_warming: "מחמם תצוגה… {{done}}/{{total}}",
    bake_preview_ready: "התצוגה מוכנה",
    bake_queued: "בתור… {{done}}/{{total}}",
    bake_paused: "מושהה… {{done}}/{{total}}",
    bake_retrying: "מנסה שוב… {{done}}/{{total}}",
    bake_pause_playback: "עיבוד ברקע מושהה בזמן ניגון",
    bake_pause_memory: "ממתין למשאבים",
    bake_pause_capacity: "המטמון הזמני מלא; הגדילו את המקום",
    bake_pause_disk: "ממתין לאחסון מטמון שאפשר לכתוב אליו",
    bake_baking: "אופה מראש… {{done}}/{{total}}",
    bake_error: "האפייה נכשלה",
    motif: "מוטיב",
    motif_version: "גרסה",
    motif_version_behind: "בספרייה גרסה {{theirs}}; בפרויקט גרסה {{ours}}, ללא שינוי.",
    motif_version_diverged: "נערך בפרויקט מאז גרסת ספרייה {{base}}, והספרייה כעת בגרסה {{theirs}}. עדכון יחליף את העריכות.",
    motif_version_differs: "שונה מגרסת הספרייה {{theirs}}.",
    motif_version_edited: "נערך בפרויקט מאז גרסת ספרייה {{base}}.",
    motif_version_hint: "הפרויקט שומר העתק משלו של המוטיב. כאן רואים איך הוא מול הספרייה: זהה, שונה, יש עדכון, או רק בפרויקט.",
    motif_text_limit: "עד {{max}} תווים",
    motif_source: "מקור",
    motif_source_copied: "הועתק",
    motif_source_copy: "העתקת נתיב",
    motif_source_hint: "העתק הפרויקט. ערכו את הקבצים בעורך שלכם: כל שמירה מעדכנת את כל הקליפים והיא צעד ביטול אחד.",
    motif_source_open: "פתיחת תיקייה",
    transition: "מעבר",
    direction: "כיוון",
    transition_delete: "מחיקת מעבר",
  },
  captions: {
    title: "כתוביות",
    empty: "ייבאו קובץ כתוביות או תמללו קליפ כדי ליצור כתוביות.",
    style_scope: "חל על כל הכתוביות",
    // The words beside the style fields; the outline aria-label below says what
    // 0 does, because the field has no visible way to.
    size_label: "גודל",
    outline_label: "קו מתאר",
    color_label: "צבע",
    outline_width: "עובי קו מתאר (px), 0 לביטול",
    height_label: "גובה (% מלמעלה)",
    words_per_line: "מילים בשורה",
    highlight_color: "צבע המילה הנאמרת",
    highlight_bg: "תיבה מאחורי המילה",
    background: "רקע",
    export_srt: "ייצוא SRT",
    seek_to: "מעבר לכתובית ב-{{timecode}}",
    count_one: "כתובית {{count}}",
    count_other: "{{count}} כתוביות",
  },
  // Clip-compute jobs: transcribe_clip / describe_clip
  // (docs/performance-settings.md#admission-lanes, ADR 0121).
  compute: {
    // One per key `phaseLabel` (shared/compute-jobs.ts) emits — tool-neutral,
    // for any surface that only has the phase. A queued job's reason is the
    // admission condition that is closed, said as what it waits FOR.
    phase: {
      queued: "ממתין להתחלה",
      queued_memory: "ממתין לזיכרון פנוי",
      queued_finalization: "ממתין לסיום ייצוא",
      queued_budget: "ממתין לכושר עיבוד",
      extracting: "מחלץ {{done}}/{{total}}",
      normalizing: "מנרמל שמע",
      loading_model: "טוען מודל",
      inferring: "מריץ מודל",
      inferring_counted: "מריץ מודל {{done}}/{{total}}",
      applying: "מחיל תוצאות",
    },
    // What job surfaces (the Activity row, the status bar, in-context
    // indicators) draw. They know the tool, so a phase can say what it does.
    // A resource refusal, summarized (`compute/computeRefusalMessage.ts`). {{task}} is
    // "Transcription" / "Description".
    refusal: {
      task_transcribe: "תמלול",
      task_describe: "תיאור",
      memory: "לא ניתן להתחיל {{task}}: חסר זיכרון. סגרו תוכנות אחרות או המתינו ונסו שוב. אם זה חוזר, כוונו את יעד הזיכרון בהגדרות → ביצועים.",
      finalization: "{{task}} ממתין לסיום ייצוא. נסו שוב כשיסתיים.",
      budget: "לא ניתן להתחיל {{task}} תוך 60 שניות: כושר העיבוד תפוס. נסו שוב כשיסתיים, או הגדילו את עוצמת העיבוד או יעד הזיכרון בהגדרות → ביצועים.",
      allowance: "{{task}} דורש יותר זיכרון מיעד הזיכרון הנוכחי. הגדילו אותו בהגדרות → ביצועים ונסו שוב.",
      queue: "יותר מדי משימות בתור. נסו שוב כשהעבודה הנוכחית תסתיים.",
      busy: "{{task}} לא קיבל משאבי עיבוד. נסו שוב בקרוב; אם זה חוזר, בדקו הגדרות → ביצועים.",
      open_settings: "פתיחת הגדרות ביצועים",
      details: "פרטים טכניים",
    },
    ui: {
      // The budget wait names what holds the capacity: the derivatives pill
      // beside it is usually the answer.
      queued_budget_detail: "ממתין לכושר עיבוד — עבודת רקע כמו יצירת פרוקסי משתמשת בו",
      extracting_audio: "מחלץ שמע",
      sampling_frames: "דוגם פריימים {{done}}/{{total}}",
      transcribing: "מתמלל",
      transcribing_percent: "מתמלל {{percent}}%",
      describing: "מתאר",
      describing_counted: "מתאר {{done}}/{{total}}",
      applying_captions: "מוסיף כתוביות",
      // In-context overlay over the source range a job reads.
      transcribing_range: "מתמלל את הטווח…",
      describing_range: "מתאר את הטווח…",
      // The short form wherever the reason does not fit; the reason goes in
      // the title.
      waiting_short: "ממתין למשאבים",
      waited: "ממתין {{duration}}",
      // A working phase that has not changed (counts included) for a while.
      stalled: "אין התקדמות כבר {{duration}}",
      stalled_hint: "השלב הנוכחי לא דיווח התקדמות זמן מה. ייתכן שהוא עדיין עובד — מקור ארוך יכול לקחת דקות לשלב.",
      caller_disconnected: "הקורא התנתק — עדיין רץ",
      caller_disconnected_hint: "הסוכן שביקש כבר לא מחובר. העבודה ממשיכה, וניסיון חוזר יקבל את התוצאה.",
      cancel: "ביטול",
      cancel_transcribe: "ביטול תמלול",
      cancel_describe: "ביטול תיאור",
      cancelling: "מבטל…",
      cancelled: "בוטל",
      cancel_failed: "לא ניתן לבטל: {{reason}}",
      tool_transcribe: "תמלול",
      tool_describe: "תיאור",
      // Durations, coarsest unit first, no leading zeros.
      duration_seconds: "{{s}} שנ׳",
      duration_minutes: "{{m}}m {{s}}s",
      duration_hours: "{{h}}h {{m}}m",
      // Completion notice: a job the person started (or joined) ended while
      // they may be looking elsewhere.
      notice_transcribe_done_title: "התמלול הסתיים",
      notice_transcribe_done_body: "\"{{clip}}\" תומלל.",
      notice_describe_done_title: "התיאור הסתיים",
      notice_describe_done_body: "\"{{clip}}\" תואר.",
      notice_transcribe_failed_title: "התמלול נכשל",
      notice_transcribe_failed_body: "תמלול \"{{clip}}\" נכשל: {{reason}}",
      notice_describe_failed_title: "התיאור נכשל",
      notice_describe_failed_body: "תיאור \"{{clip}}\" נכשל: {{reason}}",
      notice_transcribe_cancelled_body: "תמלול \"{{clip}}\" בוטל.",
      notice_describe_cancelled_body: "תיאור \"{{clip}}\" בוטל.",
      notice_transcribe_cancelled_title: "התמלול בוטל",
      notice_describe_cancelled_title: "התיאור בוטל",
      notice_dismiss: "דחייה",
    },
  },
  audio_roles: { dialogue: "דיאלוג", music: "מוזיקה", sfx: "אפקטים קוליים", voiceover: "קריינות" },
  mixer: {
    title: "מיקסר",
    gain_db: "הגבר {{role}} (dB)",
    gain_value: "{{value}} dB",
    gain_fader: "מחוון הגבר {{role}}",
    mute_hint: "השתקת {{role}} בכל מקום",
    solo_hint: "סולו {{role}} (משתיק את האחרים)",
    implied_mute_badge: "מושתק",
    implied_mute_hint: "{{role}} שקט כי תפקיד אחר בסולו",
    reset_hint: "איפוס הגבר {{role}} ל-0 dB",
    db_scale: "סולם dB",
    role_meter: "מד עוצמה {{role}}",
    master: "ראשי",
    master_meter: "מד פלט ראשי",
    master_rms: "RMS {{value}}",
    master_peak: "שיא {{value}} dB",
    peak_hold: "החזקת שיא {{value}} dB, לחצו לאיפוס",
  },
  motif_picker: {
    heading: "מוטיבים",
    loading: "טוען מוטיבים…",
    empty: "אין מוטיבים זמינים.",
    preview_heading: "תצוגה מקדימה",
    preview_canvas_size: "קנבס \u2066{{w}}×{{h}}\u2069",
    preview_loading: "טוען תצוגה…",
    props_heading: "מאפיינים",
    no_props: "(אין מאפיינים לעריכה)",
    timing_heading: "תזמון",
    insert_at: "הוספה ב-",
    track_label: "ערוץ",
    track_overlay_auto: "ערוץ חדש (נוצר אוטומטית)",
    duration_hint:
      "אורך ברירת המחדל {{value}}. אפשר לקצץ בציר הזמן.",
    add: "הוספה לציר הזמן",
    adding: "מוסיף…",
    new_button: "מוטיב חדש",
    import_button: "ייבוא מוטיב",
    export_button: "ייצוא מוטיב כ-ZIP",
    delete_button: "מחיקת מוטיב",
    delete_confirm: "להעביר את \"{{name}}\" וכל הגרסאות לסל? פרויקטים שומרים העתקים משלהם. אפשר לשחזר מהסל.",
    history_button: "היסטוריית גרסאות",
    history_title: "גרסאות של \"{{name}}\"",
    history_loading: "טוען גרסאות…",
    history_version: "גרסה {{version}}",
    history_current: "נוכחית",
    history_restore: "שחזור",
    history_restore_version: "שחזור גרסה {{version}}",
    cancel: "ביטול",
    cover_unavailable: "אין תמונת שער",
    untitled_name: "מוטיב ללא שם",
    search_placeholder: "חיפוש מוטיבים…",
    search_clear: "ניקוי חיפוש",
    no_matches: "אין מוטיבים תואמים ל-\"{{query}}\".",
    status: {
      installed: "נשמר",
      builtin: "מובנה",
      in_sync: "זהה לספרייה",
      update_available: "יש עדכון",
      modified: "שונה",
      project_only: "רק בפרויקט",
      missing: "חסר",
      invalid: "לא תקין",
      untrusted: "ללא אמון",
    },
    group_project: "הפרויקט הזה",
    group_library: "ספרייה",
    project_empty: "אין עדיין מוטיבים בפרויקט. הוסיפו מהספרייה.",
    in_project: "בפרויקט",
    in_project_missing: "בפרויקט · חסר",
    in_project_invalid: "בפרויקט · לא תקין",
    in_project_untrusted: "בפרויקט · ללא אמון",
    place_copy_hint: "הוספה מעתיקה אותו לפרויקט.",
    update_button: "עדכון העתק הפרויקט",
    update_short: "עדכון",
    update_hint: "החלפת העתק הפרויקט בגרסת הספרייה. ביטול פעולה מחזיר.",
    restore_button: "שחזור מהספרייה",
    restore_short: "שחזור",
    restore_hint: "החזרת גרסת הספרייה לתיקיית המוטיבים של הפרויקט. ביטול פעולה מחזיר את ההעתק הפגום.",
    unfinished_moved: "קבצים לא גמורים הועברו ל-{{path}}.",
    save_button: "שמירה לספרייה",
    save_confirm_title: "להחליף את \"{{name}}\" בספרייה?",
    save_confirm_body: "העתק הפרויקט יהפוך לגרסה {{to}} של \"{{name}}\". פרויקטים שמשתמשים בו שומרים העתק ויראו עדכון.",
    save_replace: "החלפה",
    save_as_new: "שמירה כמוטיב חדש",
    saving: "שומר…",
    remove_button: "הסרה מהפרויקט",
    // A library folder whose name no Motif can take (MotifPicker).
    misnamed_hint: "שמות תיקייה הם אותיות קטנות באנגלית, ספרות ומקפים. השם ישתנה ל-\"{{to}}\".",
    rename_folder: "שינוי שם תיקייה",
    rename_folder_to: "שינוי שם התיקייה \"{{id}}\" ל-\"{{to}}\"",
    unavailable_title: "אי אפשר לרנדר את \"{{name}}\"",
    unavailable_hint: "שחזרו את התיקייה תחת Motifs/{{id}}/, תקנו את הקבצים, או שחזרו מהספרייה.",
    // A project Motif that cannot render (motifs/MotifProblem.tsx); an
    // invalid one's package error follows on its own line, untranslated.
    problem: {
      missing: "Motifs/{{id}}/ חסרה",
      invalid: "Motifs/{{id}}/ אינה מוטיב תקין",
      untrusted: "ללא אמון במחשב הזה",
    },
  },
  // File > Check portability (portability/): what the project folder does
  // not carry.
  // Open project (startup/openProject.ts): one picker for a project file or a
  // pack, on the start screen and in the File menu.
  open_project: {
    title: "פתיחת פרויקט Blink Editor",
    filter: "פרויקט או אריזה של Blink Editor",
    legacy_filter: "פרויקט WeftCut 0.8 ‏({{file}})",
    failed_title: "לא ניתן לפתוח את הפרויקט",
    // A file opened from the desktop while the editor is busy.
    busy: "משימה אחרת עדיין רצה. פתחו את הקובץ כשתסתיים.",
  },
  // Pack project and unpack (pack/): the project in one file and back. Percent
  // and bytes only, never a remaining-time estimate.
  pack: {
    title: "אריזת פרויקט",
    size_one: "קובץ {{count}} · {{size}}",
    size_other: "{{count}} קבצים · {{size}}",
    licence: "בדקו רישיונות גופנים לפני שיתוף האריזה.",
    cancel: "ביטול",
    pack: "אריזה…",
    save_title: "אריזת פרויקט",
    filter: "אריזת Blink Editor",
    bytes: "{{done}} מתוך {{total}}",
    done_title: "הפרויקט נארז",
    failed_title: "האריזה נכשלה",
    parent_title: "בחרו היכן לשים את \"{{folder}}\"",
    busy: "אריזה או פריסה כבר רצה.",
    no_project: "אין פרויקט פתוח.",
    not_a_pack: "הקובץ אינו אריזת Blink Editor: {{detail}}",
    folder_not_empty: "בתיקייה כבר יש \"{{folder}}\" לא ריקה. בחרו תיקייה אחרת.",
    no_space: "אין מספיק מקום: הפרויקט צריך {{needed}}, בכונן {{available}}.",
    pack_failed: "לא ניתן לארוז את הפרויקט: {{detail}}",
    unpack_failed: "לא ניתן לפרוס את הפרויקט: {{detail}}",
  },
  portability: {
    title: "בדיקת ניידות",
    loading: "בודק…",
    portable: "בתיקייה יש כל מה שהפרויקט צריך.",
    lead: "תיקיית הפרויקט לא מכילה את אלה.",
    media_outside: "מדיה מחוץ לתיקייה",
    media_missing: "מדיה חסרה",
    motifs_missing: "מוטיבים חסרים",
    motifs_invalid: "מוטיבים לא תקינים",
    fonts_excluded: "גופנים שהוחרגו מהפרויקט",
    excluded: "מוחרג",
    excluded_not_installed: "מוחרג · לא מותקן כאן",
    fonts_manage: "פתיחת הגדרות > פרויקט > גופנים",
    fonts_missing: "גופנים חסרים",
    style_outside: "הסגנון לא בתיקייה",
    untracked: "לא נכלל בהעתק",
    untracked_hint: "אף קליפ לא משתמש בתיקיות המוטיב האלה.",
    trash: "העברה לסל",
    trash_folder: "העברת Motifs/{{name}}/ לסל",
  },
  // The project trust dialog (motifs/ProjectTrustDialog.tsx, ADR 0182) and the
  // Motifs panel's note on its project group. A row's facts are a static read
  // of the Motif's files. `agent_prompt` is pasted into an agent: it must name
  // project://session and read_motif as written.
  project_trust: {
    title: "להריץ את המוטיבים של הפרויקט?",
    lead_one: "ב-{{project}} יש מוטיב {{count}} שעוד לא רץ במחשב הזה. מוטיבים מריצים קוד שהגיע עם הפרויקט. אם תתנו אמון, הם ירוצו מעכשיו, כולל כאלה שיתווספו.",
    lead_other: "ב-{{project}} יש {{count}} מוטיבים שעוד לא רצו במחשב הזה. מוטיבים מריצים קוד שהגיע עם הפרויקט. אם תתנו אמון, הם ירוצו מעכשיו, כולל כאלה שיתווספו.",
    lead_none: "מוטיבים מריצים קוד שהגיע עם הפרויקט. אם תתנו אמון ב-{{project}}, הם ירוצו מעכשיו, כולל כאלה שיתווספו.",
    loading: "קורא את מוטיבי הפרויקט…",
    show_one: "הצגת מוטיב {{count}}",
    show_other: "הצגת {{count}} מוטיבים",
    files_value_one: "קובץ {{count}} · {{size}}",
    files_value_other: "{{count}} קבצים · {{size}}",
    wasm: "WebAssembly",
    workers: "Workers",
    minified: "קוד ממוזער",
    later: "מאוחר יותר",
    trust: "לתת אמון בפרויקט",
    trusting: "נותן אמון…",
    changed: "המוטיבים השתנו. זה מה שבתיקייה עכשיו.",
    ask_agent: "לבקש מסוכן לבדוק קודם",
    ask_agent_copied: "הועתק. הדביקו לסוכן; הוא רק קורא את הקבצים ולא מריץ.",
    agent_prompt: "Before I trust the Blink Editor project “{{project}}”, check its Motifs for me. Read the resource project://session: motifs.untrusted lists them ({{ids}}). Read each one with the read_motif tool. Only read: do not run, preview, export or edit anything, and do not add, place or change any Motif. Then tell me what each Motif does, anything in its code that looks risky (network access, obfuscated or minified code, WebAssembly, Workers), and whether you recommend trusting the project.",
    panel_untrusted_one: "{{count}} ללא אמון",
    panel_untrusted_other: "{{count}} ללא אמון",
    panel_action: "לתת אמון בפרויקט הזה…",
  },
  motif_proposal: {
    heading_one: "מוטיב אחד ממתין לאישורכם",
    heading_many: "{{count}} מוטיבים ממתינים לאישורכם",
    notice: "מוטיב ממתין לאישור",
    notice_many: "{{count}} מוטיבים ממתינים לאישור",
    notice_hint: "סוכן הציע לפרסם מוטיב. פתחו מוטיבים כדי לצפות ולאשר או לדחות.",
    region: "הצעת פרסום: {{name}}",
    target_new: "מוטיב חדש \"{{id}}\"",
    target_update: "מחליף את \"{{id}}\" גרסה {{from}} → {{to}}",
    diff_heading: "שינויים",
    diff_new: "עוד לא בספרייה.",
    diff_none: "אותם קבצים ומאפיינים כמו בספרייה.",
    diff_files: "קבצים — נוספו: {{added}} · הוסרו: {{removed}} · שונו: {{changed}}",
    diff_props: "מאפיינים — נוספו: {{added}} · הוסרו: {{removed}} · שונו: {{changed}}",
    diff_empty_list: "אין",
    approval_effect: "אישור משנה רק את הספרייה. אין שינוי בפרויקט.",
    approve_as_new: "אישור כמוטיב חדש",
    note_label: "הערה לסוכן (לא חובה)",
    note_placeholder: "למה, או מה לשנות",
    approve: "אישור",
    reject: "דחייה",
    deciding: "שומר…",
  },
  status_bar: {
    label: "יומן פעילות",
    empty: "אין עדיין פעילות",
    source_user: "משתמש",
    source_agent: "סוכן · {{client}}",
    source_system: "מערכת",
    open_log: "פתיחת היומן",
    close_log: "סגירת היומן",
    unseen_errors_one: "שגיאה חדשה {{count}}",
    unseen_errors_other: "{{count}} שגיאות חדשות",
    announce_error_prefix: "שגיאה",
    // Background work in one pill (logs/WorkPill.tsx): one piece of work is
    // named by what it does, several are counted.
    work: {
      title: "עבודת רקע",
      // A running recording leads the pill; its time stands in the label's place.
      recording: "הקלטה",
      group_recording: "הקלטה",
      recording_detail: "נשמר למאגר המדיה",
      // A paused recording's time, standing still.
      recording_paused: "מושהה · {{time}}",
      recording_pause: "השהיה",
      recording_resume: "המשך",
      recording_stop: "עצירה",
      recording_cancel: "ביטול",
      many: "{{count}} בביצוע",
      waiting: "{{count}} בהמתנה",
      transcribing: "מתמלל",
      describing: "מתאר",
      derivatives: "יוצר נגזרות",
      agent: "הסוכן עובד",
      group_compute: "משימות קליפ",
      group_agent: "סוכן",
      group_derivatives: "נגזרות",
      open_agent_panel: "פתיחה בחלונית הסוכן",
      job_name: "{{tool}} · {{clip}}",
      media_unnamed: "פריט מדיה",
      kind_proxy: "פרוקסי",
      kind_thumbnails: "תמונות ממוזערות",
      kind_waveform: "צורת גל",
      kind_conform: "התאמת שמע",
      kind_audio_fx: "אפקטי שמע",
      group_export: "ייצוא",
      group_fonts: "גופנים",
      fonts_copying: "מעתיק גופנים {{done}}/{{total}}",
      fonts_closing: "מעתיק גופנים לפרויקט…",
      group_pack: "אריזה",
      packing: "אורז",
      packing_percent: "אורז {{percent}}%",
      unpacking: "פורס",
      unpacking_percent: "פורס {{percent}}%",
      pack_cancelling: "מבטל…",
      cancel_pack: "ביטול אריזה",
      cancel_unpack: "ביטול פריסה",
      // The export leads the pill; the rest of the work is counted after it.
      with_more: "{{label}} · ועוד {{count}}",
    },
  },
  save_status: {
    badge: "השמירה נכשלה",
    announce: "השמירה נכשלה: {{reason}}",
    last_saved: "נשמר לאחרונה ב-{{time}}",
    never_saved: "לא נשמר מאז פתיחת הפרויקט",
    card_body: "עריכות אחרונות עוד לא בדיסק. Blink Editor ממשיכה לנסות לשמור.",
    folder: "תיקיית הפרויקט: {{dir}}",
    retry: "ניסיון נוסף עכשיו",
    retrying: "שומר…",
    retry_failed: "השמירה נכשלה שוב.",
    save_as: "שמירה בשם…",
    open_folder: "פתיחת תיקייה",
    open_folder_failed: "לא ניתן לפתוח את התיקייה: {{detail}}",
    reason: {
      disk_full: "הדיסק מלא.",
      no_permission: "ל-Blink Editor אין הרשה לכתוב לתיקיית הפרויקט.",
      in_use: "תוכנה אחרת משתמשת בקובץ הפרויקט.",
      folder_missing: "תיקיית הפרויקט חסרה.",
      read_only: "תיקיית הפרויקט בכונן לקריאה בלבד.",
      other: "לא ניתן לכתוב את קובץ הפרויקט ({{code}}).",
      unknown: "לא ניתן לכתוב את קובץ הפרויקט.",
    },
  },
  // The bell and its notification center (notifications/NotificationBell.tsx).
  notifications: {
    title: "דורש תשומת לב",
    empty: "אין דברים שדורשים טיפול",
    bell: "דורש תשומת לב: {{level}}",
    bell_clear: "אין דברים שדורשים טיפול",
    level_info: "מידע",
    level_warn: "אזהרה",
    level_error: "שגיאה",
    dismiss_hint_settings: "מסתיר כאן; נשאר בהגדרות · {{page}}",
    dismiss_hint_folder: "מסתיר כאן; הקבצים נשארים ב-{{folder}}",
    dismiss_hint_update: "בלי תזכורת או הורדה אוטומטית לגרסה הזו; עזרה · בדיקת עדכונים עדיין תציע אותה",
    review_title_one: "שינוי {{count}} לבדיקה",
    review_title_other: "{{count}} שינויים לבדיקה",
    review_body: "בדקו את העריכות שלכם ושל הסוכן בלשונית שינויים.",
    review_action: "פתיחת בדיקה",
    update_action: "תצוגה",
    update_body_available: "הורידו והפעילו מחדש לעדכון.",
    update_body_ready: "הפעילו מחדש להתקנה.",
    update_body_error: "פתחו את העדכון לניסיון נוסף.",
  },
  log: {
    agent_call: "{{tool}}",
    playback_dropped_frames: "הניגון לא עמד בקצב: {{dropped}} פריימים דולגו ו-{{late}} איחרו. איכות תצוגה נמוכה יותר תעזור.",
    shortcut_ok: "{{label}}",
    shortcut_started: "{{label}}…",
    shortcut_failed: "הפעולה {{label}} לא הצליחה: {{error}}",
    changed_range_at: "טווח שהשתנה {{index}} מתוך {{count}} · {{line}}",
    changed_range_last: "אין טווח שינוי מאוחר יותר",
    changed_range_first: "אין טווח שינוי מוקדם יותר",
    // Project fonts (main/fonts/projectFonts.ts). `names` is an array, joined
    // by the locale's list format; `fonts_copied_more` names the first
    // families and counts the rest in `more`. `layers` is a count.
    fonts_copied: "הועתקו {{names, list(style: narrow)}} אל Fonts/. בדקו רישיונות לפני שיתוף תיקיית הפרויקט.",
    fonts_copied_more: "הועתקו {{names, list(style: narrow)}} ועוד {{more}} אל Fonts/. בדקו רישיונות לפני שיתוף תיקיית הפרויקט.",
    font_recopied: "{{name}} היה חסר ב-Fonts/ והועתק שוב. כדי להשאיר גופן מחוץ לפרויקט, החריגו אותו בהגדרות > פרויקט > גופנים.",
    fonts_missing: "{{name}} לא מותקן כאן. קליפים שצוירו בגופן אחר: {{layers}}.",
    save_failing: "השמירה נכשלה: אי אפשר לכתוב את project.wcpr",
    save_recovered: "הפרויקט נשמר שוב",
    // A trusted project's Motifs whose files changed while the app was closed
    // (main/state/ts-actor-host.ts). `ids` arrives joined by main.
    motifs_changed_while_closed: "מוטיבים השתנו בזמן ש-Blink Editor הייתה סגורה: {{ids}}. הפרויקט מהימן, ולכן הם רצים.",
    level_filter: "סינון לפי חומרה",
    level_all: "הכול",
    level_info: "מידע ומעלה",
    level_warn: "אזהרה ומעלה",
    level_errorOnly: "שגיאות בלבד",
    category_filter: "סינון לפי קטגוריה",
    category_Shortcut: "קיצור",
    category_Mcp: "MCP",
    category_Job: "משימה",
    category_Export: "ייצוא",
    category_Import: "ייבוא",
    category_Project: "פרויקט",
    category_System: "מערכת",
    category_Agent: "סוכן",
    source_filter: "סינון לפי מקור",
    source_User: "משתמש",
    source_Agent: "סוכן",
    source_System: "מערכת",
    search_placeholder: "חיפוש בהודעות ובפרטים…",
    autoscroll_on: "גלילה אוטומטית: פעילה",
    autoscroll_off: "גלילה אוטומטית: כבויה",
    autoscroll_hint: "הפעלה/כיבוי גלילה לרשומה החדשה",
    copy: "העתקה",
    clear: "ניקוי",
    open_folder: "פתיחת תיקיית היומנים",
    open_folder_unavailable_hint: "פתחו קודם סביבת עבודה.",
    close: "סגירת יומן הפעילות",
    resize: "שינוי גובה המסוף",
    empty: "אין רשומות שמתאימות לסינון.",
    op_counter_hint: "הרחבת שינויי המצב של הפעולה",
    toggle_details: "הצגת/הסתרת פרטים",
    showing_of: "מוצגות {{shown}} / {{total}}",
    op_state_Started: "התחיל",
    op_state_Ok: "סיום",
    op_state_Err: "נכשל",
    export_started: "מייצא {{path}}",
    export_ok: "יוצא {{path}}",
    export_failed: "הייצוא נכשל: {{error}}",
    export_cancelled: "הייצוא בוטל",
    cleared: "היומן נוקה",
    scale_layer_unavailable: "אי אפשר לשנות גודל — מידות התצוגה לא זמינות או שגודל הקליפ אפס",
    center_layer_unstaged:
      "אי אפשר למרכז קליפ שעוד לא הוצג בתצוגה",
    cross_composition_copy:
      "אי אפשר להעתיק קליפ בין צירי זמן — שחררו בלי Alt כדי להעביר",
    paste_keyframes_no_target: "בחרו קליפ כדי להדביק פריימי מפתח",
    paste_keyframes_skipped:
      "דולגו {{params}} — הקליפים שנבחרו לא כוללים אותם",
    auto_caption_started: "מתמלל את \"{{clip}}\"",
    // Several clips are counted, not listed: their names are in the Caption
    // Panel the moment the cues land, and a row that named six clips would be a
    // paragraph. The failure row names the ONE clip that matters.
    auto_caption_started_many: "מתמלל {{count}} קליפים",
    auto_caption_done: "נוספו {{cues}} כתוביות ({{engine}})",
    auto_caption_failed: "תמלול \"{{clip}}\" נכשל: {{reason}}",
    // A cancelled job is not a failure: the clip is named, nothing else is said.
    auto_caption_cancelled: "תמלול \"{{clip}}\" בוטל",
    auto_caption_quiet: "עוצמת שמע המקור של \"{{clip}}\" נמוכה. התמלול עלול לפספס דיבור או לזהות שפה שגויה.",
    auto_caption_level_unavailable: "לא ניתן לבדוק את עוצמת שמע המקור של \"{{clip}}\".",
    auto_caption_normalize_requested: "מנרמל את העתק התמלול של \"{{clip}}\" לפי בקשתכם.",
    auto_caption_normalized: "העתק התמלול של \"{{clip}}\": הגבר +{{gain}} dB. עוצמת המקור וציר הזמן לא השתנו.",
    shots_analyze_started: "מנתח שוטים ב-\"{{clip}}\"",
    // The CANDIDATE count, not a shot count: the scan's product is the
    // candidate list, and how many shots come out of it is whatever threshold
    // is read next.
    shots_analyze_done: "נמצאו {{candidates}} מועמדים לשוטים ב-\"{{clip}}\"",
    // Only reached when the failure is not a structured refusal — a refusal
    // carries its own key and closes the op under that instead.
    shots_analyze_failed: "ניתוח שוטים של \"{{clip}}\" נכשל: {{error}}",
    // The SPAN count both ways: it is what the pass costs (three ffmpeg
    // extracts each, for the spans no pass had measured) and what came back.
    shots_stats_started: "מודד {{spans}} שוטים ב-\"{{clip}}\"",
    shots_stats_done: "נמדדו {{spans}} שוטים ב-\"{{clip}}\"",
    // Only reached when the failure is not a structured refusal, as above.
    shots_stats_failed:
      "מדידת שוטים ב-\"{{clip}}\" נכשלה: {{error}}",
    // One Started row per verb rather than one with the verb interpolated: a
    // discard announces two counts, and a translated sentence cannot carry an
    // untranslated verb name. The Started rows say how much of the review went
    // out; the terminal rows say what came back, which for a discard is
    // survivors and not the boundaries it cut at.
    shots_apply_split_started: "מפצל את \"{{clip}}\" ב-{{cuts}} חיתוכי שוטים",
    shots_apply_split_done: "\"{{clip}}\" פוצל ל-{{segments}} קטעים",
    shots_apply_mark_started: "מסמן {{cuts}} חיתוכי שוטים ב-\"{{clip}}\"",
    shots_apply_mark_done:
      "נוספו {{markers}} סמני חיתוך ל-\"{{clip}}\"",
    shots_apply_discard_started:
      "מפצל את \"{{clip}}\" ב-{{cuts}} חיתוכים, משליך {{discarded}} שוטים",
    shots_apply_discard_done:
      "{{segments}} קטעים נשמרו מ-\"{{clip}}\", {{discarded}} הושלכו",
    // Only reached when the failure is not a structured refusal — a refusal
    // closes the op under its own curated key instead.
    shots_apply_failed:
      "החלת חיתוכי שוטים על \"{{clip}}\" נכשלה: {{error}}",
    // Two terminal rows and not one with a flag, because the difference is what
    // the run COST: a cached hit billed nothing, and that is the fact worth
    // reading in the record.
    voiceover_started: "יוצר קריינות — {{chars}} תווים, {{voice}}",
    voiceover_done: "נוספה קריינות — {{chars}} תווים, {{voice}}",
    voiceover_done_cached:
      "נוספה קריינות — שימוש בשמע שמור, בלי חיוב",
    recording_done: "נוספה הקלטה — {{name}}",
    // The skipped count is why this row is a warning: the file plays, but
    // holds fewer distinct pictures than the source showed.
    recording_done_skipped:
      "נוספה הקלטה — {{name}}. המקודד פיגר; תמונות שדולגו: {{skipped}}",
    recording_ended_early:
      "ההקלטה נעצרה מוקדם — {{name}} מכיל את מה שהוקלט",
    // A placed take's rows say where its clip went.
    recording_done_placed: "נוספה הקלטה — {{name}}, ב-{{composition}} ב-{{timecode}}",
    recording_done_skipped_placed:
      "נוספה הקלטה — {{name}}, ב-{{composition}} ב-{{timecode}}. המקודד פיגר; תמונות שדולגו: {{skipped}}",
    recording_ended_early_placed:
      "ההקלטה נעצרה מוקדם — {{name}} מכיל את מה שהוקלט, ב-{{composition}} ב-{{timecode}}",
    recording_not_placed_gone:
      "{{name}} במאגר המדיה ולא בציר הזמן: {{composition}} נמחק בזמן ההקלטה",
    recording_not_placed_closed:
      "{{name}} במאגר המדיה ולא בציר הזמן: הפרויקט נסגר בזמן ההקלטה",
    recording_not_placed: "{{name}} במאגר המדיה, אבל לא ניתן להציב אותו ב-{{composition}}",
    // One sentence per reason the user can act on; the rest name their code.
    recording_failed: "ההקלטה נכשלה ({{reason}})",
    recording_failed_capture: "ההקלטה נכשלה: לא ניתן להקליט את המקור",
    recording_failed_audio: "לא ניתן להקליט שמע. בדקו את הקלט והרשאות המערכת.",
    recording_failed_too_large:
      "ההקלטה נכשלה: הגודל וקצב הפריימים גדולים מדי. בחרו גודל קטן יותר או 30 fps בהגדרות → הקלטה",
    recording_failed_no_encoder:
      "ההקלטה נכשלה: אין מקודד H.264 לגודל ולקצב האלה. בחרו גודל קטן יותר או 30 fps בהגדרות → הקלטה",
    recording_failed_no_picture: "ההקלטה נכשלה: המקור נסגר לפני התמונה הראשונה",
    recording_failed_file: "ההקלטה נכשלה: לא ניתן לכתוב את הקובץ",
    recording_failed_kept: "לא ניתן לשמור את ההקלטה בפרויקט. מה שהוקלט נשמר ב-{{kept}}",
    recording_failed_import: "ההקלטה נשמרה ב-{{kept}}, אבל לא ניתן להוסיף למאגר המדיה",
    recording_cancelled: "ההקלטה בוטלה לפני שהתחילה",
    // The guard of Play timeline: playback stalled while a take recorded against it.
    recording_playback_guarded: "הניגון נעצר כדי להגן על ההקלטה; ההקלטה ממשיכה",
    mark_pauses_started: "מסמן הפסקות ב-\"{{clip}}\"",
    // The COUNT is the whole point of the row: the marks land in the ruler's
    // lower half, which the user may not have been looking at.
    mark_pauses_done: "נוספו {{markers}} סמני הפסקה ל-\"{{clip}}\"",
    remove_pauses_started: "מסיר הפסקות מ-\"{{clip}}\"",
    // The TOTAL beside the count, unlike the marking row's count alone: a
    // removal shortens the film, and how much it took out is what says how far
    // everything downstream moved. It is the sum of the CORES cut, not of the
    // pauses found — each one keeps its pad.
    remove_pauses_done:
      "{{removed}} הפסקות הוסרו מ-\"{{clip}}\", {{total}} בסך הכול",
    describe_started: "מתאר את \"{{clip}}\"",
    // The engine AND the model, unlike the transcription row's engine alone:
    // one runtime serves several vision models here, so the engine tag on its
    // own does not say which weights answered.
    describe_done:
      "{{segments}} טווחים מתוארים ב-\"{{clip}}\" ({{engine}}, {{model}})",
    describe_cancelled: "תיאור \"{{clip}}\" בוטל",
    // A resource refusal, summarized (`compute/computeRefusalMessage.ts`); the native
    // sentence stays in the row's details.
    describe_failed: "תיאור \"{{clip}}\" נכשל: {{reason}}",
  },
  // Edit-stack row labels — one per `HISTORY_SUMMARY` entry in
  // main/state/history-labels.ts, which owns the English source text. The three
  // templated summaries (media.remove_cascade, audio.set_role_gain,
  // checkpoint.restore) take their `{{…}}` values from the entry's `label_args`;
  // history-labels.test.ts gates the placeholders against what each builder
  // actually supplies, so one can never render literally.
  history: {
    initial: "מצב התחלתי",
    layer: {
      add: "נוסף קליפ",
      add_multi_one: "נוסף קליפ {{count}}",
      add_multi_other: "נוספו {{count}} קליפים",
      paste: "הודבק קליפ",
      duplicate: "שוכפל קליפ",
      paste_multi_one: "שוכפל קליפ {{count}}",
      paste_multi_other: "שוכפלו {{count}} קליפים",
      enabled_multi_one: "הופעל קליפ {{count}}",
      enabled_multi_other: "הופעלו {{count}} קליפים",
      disabled_multi_one: "הושבת קליפ {{count}}",
      disabled_multi_other: "הושבתו {{count}} קליפים",
      move: "הוזז קליפ",
      shift: "הוסטו קליפים",
      move_to_new_track: "הועבר לערוץ חדש",
      // The named form wins whenever the destination carries a stored label;
      // the unnamed one covers a derived `Group N` and the root, neither of
      // which main can name.
      move_to_composition_one: "קליפ {{count}} הועבר ל-{{composition}}",
      move_to_composition_other: "{{count}} קליפים הועברו ל-{{composition}}",
      move_to_composition_unnamed_one: "קליפ {{count}} הועבר למקום אחר",
      move_to_composition_unnamed_other: "{{count}} קליפים הועברו למקום אחר",
      restack: "שונה סדר קליפ",
      trim: "קוצץ קליפ",
      split: "פיצול קליפ",
      split_by_shots: "קליפ פוצל לפי שוטים",
      delete_multi: "נמחקו קליפים",
      ripple_delete: "נמחקו קליפים וסגירת רווח",
      split_and_ripple: "פוצל קליפ ונסגרו הרווחים",
      delete_start: "נמחקה התחלת הקליפ",
      delete_end: "נמחק סוף הקליפ",
      update: "עודכן קליפ",
      update_params: "עודכנו פרמטרי קליפ",
      keyframe_param: "הונפש פרמטר",
      keyframe_params: "הונפשו פרמטרים",
      keyframe_params_multi: "הונפשו פרמטרים בכמה קליפים",
      scale_link: "קנה מידה קושר",
      scale_unlink: "בוטל קישור קנה מידה",
      separate_audio: "הופרד שמע",
      frame: "מוסגר קליפ מחדש",
      freeze: "הוקפא פריים",
      extract_audio: "חולץ שמע",
      cut_to_beat: "חיתוך לפי הקצב",
      reverse: "קליפ נוגן לאחור",
      unreverse: "קליפ חזר לנגן קדימה",
      paste_attributes: "הודבקו מאפיינים",
      add_av_pair: "נוסף זוג וידאו/שמע",
      // A recording placed on the timeline: its clip and fresh track in one entry.
      record: "הוקלט \"{{name}}\"",
    },
    // A selected gap closed (docs/features.md#ripple-delete): the subject is
    // the gap, no clip went.
    gap: {
      close: "נסגר רווח",
    },
    track: {
      add: "נוסף ערוץ",
      delete: "נמחק ערוץ",
      move: "הוזז ערוץ",
      rename: "שונה שם ערוץ",
      add_caption: "נוספו כתוביות",
    },
    marker: {
      add: "נוסף סמן",
      add_shots: "נוספו סמני שוטים",
      update: "עודכן סמן",
      remove: "הוסר סמן",
      attach: "סמן עוגן לקליפ",
      detach: "סמן נותק",
    },
    effect: {
      add: "נוסף אפקט",
      update: "עודכן אפקט",
      reorder: "שונה סדר אפקטים",
      remove: "הוסר אפקט",
    },
    transition: {
      add: "נוסף מעבר",
      update: "עודכן מעבר",
      remove: "הוסר מעבר",
    },
    link: {
      create: "נוצר קישור",
      dissolve: "בוטל קישור",
      add_members: "נוספו לקישור",
      remove_members: "הוסרו מקישור",
    },
    group: {
      create_one: "קובץ קליפ {{count}} לקבוצה",
      create_other: "קובצו {{count}} קליפים",
      add_members_one: "נוסף קליפ {{count}} לקבוצה",
      add_members_other: "נוספו {{count}} קליפים לקבוצה",
      ungroup: "קבוצה פורקה",
      rename: "שונה שם קבוצה",
    },
    composition: { delete: "נמחקה קבוצה", reframe: "שינוי צורת הפריים" },
    caption: { restyle: "עוצבו כתוביות מחדש", correct: "תוקן טקסט כתוביות", merge: "מוזגו כתוביות" },
    style: { restyle: "עוצב לפי סגנון הפרויקט" },
    media: {
      remove_cascade_one: "הוסרה מדיה {{media}} וקליפ {{count}} שהשתמש בה",
      remove_cascade_other: "הוסרה מדיה {{media}} ו-{{count}} קליפים שהשתמשו בה",
    },
    audio: { set_role_gain: "הגדרת הגבר {{role}}" },
    motif: {
      add: "נוסף מוטיב {{motif}}",
      edit: "נערך מוטיב {{motif}}",
      remove: "הוסר מוטיב {{motif}}",
      update: "עודכן מוטיב {{motif}} מהספרייה",
    },
    checkpoint: { restore: "שוחזר לנקודת השמירה \"{{label}}\"" },
    review: { revert: "בוטלו שינויים שלא נבדקו" },
  },
  // The History Panel's own chrome. The ROW text comes from `history.*` above
  // (main records the key at commit time); everything here is panel furniture.
  history_panel: {
    // No "empty" string: the stack always holds at least the `Initial` seed and
    // the read cannot fail, so the only rowless moment is before the first
    // fetch settles.
    loading: "טוען היסטוריה…",
    // Eviction header. Non-interactive: those snapshots are gone, so there is
    // nothing to jump to.
    evicted_one: "צעד מוקדם {{count}} מחוץ לטווח",
    evicted_other: "{{count}} צעדים מוקדמים מחוץ לטווח",
    jump_hint: "קפיצה למצב הזה",
    current_hint: "המצב הנוכחי",
    redo_hint: "קפיצה קדימה למצב הזה",
    locked_hint: "ההיסטוריה נעולה: {{reason}}",
    actor_user: "אתם",
    agent_client: "סוכן: {{client}}",
    group_steps_one: "צעד {{count}}",
    group_steps_other: "{{count}} צעדים",
    group_jump_hint: "קפיצה למצב שלפני ההרצה",
    // Boundary case: eviction ate the run's predecessor, so no stack index
    // holds "before this run" any more.
    group_jump_unavailable: "המצב שלפני ההרצה מחוץ לטווח",
    expand_group: "הצגת כל הצעדים",
    collapse_group: "כיווץ ההרצה",
    // Joins entity names on a row and the counted phrases in a group header.
    list_separator: ",",
    // Aggregate counting: `Split layer ×2, Added marker ×4`.
    aggregate_item: "{{label}} ×{{count}}",
    // ── Checkpoints (own section above the stack) ────────────────────────────
    checkpoints_title: "נקודות שמירה",
    // Load-bearing, not chrome: checkpoints are absent from serialize.ts /
    // persistence.ts and `replace_state` clears them, so a user reading them as
    // durable saves loses work.
    checkpoints_note: "להפעלה הזו בלבד — נקודות שמירה נמחקות בסגירת הפרויקט.",
    checkpoint_create: "חדשה",
    checkpoint_create_hint: "שמירת המצב הנוכחי כנקודת שמירה",
    checkpoint_create_title: "נקודת שמירה חדשה",
    checkpoint_create_confirm: "יצירה",
    checkpoint_cancel: "ביטול",
    checkpoint_label: "שם",
    checkpoint_label_placeholder: "חיתוך גס מוכן",
    checkpoint_restore: "שחזור",
    checkpoint_restore_hint: "שחזור המצב מנקודת השמירה",
    checkpoint_delete: "מחיקה",
    checkpoint_delete_hint: "מחיקת נקודת השמירה",
    checkpoint_delete_title: "מחיקת נקודת שמירה",
    checkpoint_delete_body: "נקודת השמירה \"{{label}}\" תימחק.",
    // Whose checkpoint this is. The destructive case is cross-actor: an agent
    // session's `Pre-agent:` checkpoint may be that session's only way back, and
    // nothing else in the dialog says the checkpoint isn't yours.
    checkpoint_delete_owner_user: "אתם יצרתם את נקודת השמירה.",
    checkpoint_delete_owner_agent: "הסוכן \"{{client}}\" יצר את נקודת השמירה.",
    checkpoint_delete_note: "אי אפשר לבטל מחיקה של נקודת שמירה.",
    checkpoint_delete_confirm: "מחיקה",
    checkpoint_deleting: "מוחק…",
  },
  // Display labels for Rust-side enum discriminants. Keep keys lowercase so
  // `t("kinds." + value.toLowerCase())` works directly.
  kinds: {
    // MediaKind / TrackKind
    video: "וידאו",
    audio: "שמע",
    image: "תמונה",
    subtitle: "כתוביות",
    // LayerParams discriminants
    videoclip: "וידאו",
    imageoverlay: "תמונה",
    text: "טקסט",
    motif: "מוטיב",
    color: "צבע",
    compositionref: "קבוצה",
    // Markers have no kind discriminant; the history panel's entity-label chain
    // uses this as their last rung so a blank-labelled marker never renders as a
    // raw uuid (main/state/history-labels.ts).
    marker: "סמן",
  },
  // The voiceover dialog.
  transcription_input: {
    title: "בדיקת שמע לפני תמלול",
    quiet: "לקליפים האלה עוצמת שמע מקור נמוכה. התמלול עלול לפספס מילים או לזהות שפה שגויה.",
    unavailable: "לא ניתן לבדוק את עוצמת השמע בקליפים האלה. ייתכן שצורות הגל עדיין בהכנה.",
    unchanged: "\"להמשיך בעוצמה המקורית\" משתמש בשמע כמו שהוא. קובצי המדיה ועוצמת ציר הזמן לא משתנים בשתי האפשרויות.",
    normalize_note: "\"נרמול ותמלול\" משנה רק את העתקי השמע להרצה הזו בקליפים השקטים. שיא יעד: ‎−3 dBFS; הגברה מרבית: 24 dB. ההגבר בפועל נמדד ונרשם. שקט וקליפים שלא נבדקו נשארים בעוצמה המקורית; גם רעש הרקע עלול להתחזק.",
    estimate: "הגברה משוערת +{{gain}} dB",
    normalize: "נרמול ותמלול",
    remedy: "אפשר לבטל ולבדוק את השמע קודם. התמלול קורא את המקור; עוצמה ואפקטים בציר הזמן לא משנים את הקלט.",
    cancel: "ביטול",
    continue: "להמשיך בעוצמה המקורית",
  },
  recording: {
    title: "הקלטה",
    source: "מקור",
    loading: "קורא מסכים וחלונות…",
    system_picker: "המערכת תשאל מה להקליט כשההקלטה מתחילה.",
    system_source: "מסך או חלון",
    kind_cameras: "מצלמות",
    // The switch over the source list; off records the microphone alone.
    video: "וידאו",
    audio_only_preview: "מקליט רק את המיקרופון, לקובץ MP3.",
    no_video_sources: "לא נמצאו מסך, חלון או מצלמה.",
    camera_number: "מצלמה {{number}}",
    microphone: "מיקרופון",
    microphone_device: "התקן מיקרופון",
    mic_number: "מיקרופון {{number}}",
    mic_none: "לא נמצא מיקרופון",
    mic_level: "עוצמת מיקרופון",
    mic_unavailable: "המיקרופון לא זמין",
    mic_denied: "אשרו גישה למיקרופון בהגדרות המערכת.",
    camera_denied: "אשרו גישה למצלמה בהגדרות המערכת.",
    audio_off: "כבוי",
    system_audio: "שמע המערכת",
    system_audio_hint: "כל מה שהמחשב מנגן",
    kind_displays: "מסכים",
    kind_windows: "חלונות",
    preview_none: "אין תצוגה",
    // Read by screen readers while the picked source's live preview opens.
    preview_loading: "טוען תצוגה",
    name: "שם",
    // What an empty name becomes.
    name_placeholder: "השאירו ריק לשם ברירת המחדל",
    // A display in the source list, numbered left to right as the monitors stand.
    display_monitor: "מסך {{number}}",
    // The one display source some systems offer instead of one per monitor.
    display_all_monitors: "כל המסכים",
    // The settings the recording will use, read back beside the Start button.
    summary: "{{size}} · \u2066{{fps}} fps\u2069 · איכות {{quality}}",
    summary_audio: "MP3 · מונו · 128 kbps",
    // Follows the summary, after " · ", only when Settings → Recording has a countdown.
    summary_countdown: "ספירה של {{seconds}} שנ׳",
    // The Timeline card: whether the take lands on the timeline as a clip, and where.
    timeline: "ציר זמן",
    place_on_timeline: "הצבה בציר הזמן",
    place_hint: "כל הקלטה מקבלת ערוץ חדש",
    place_no_composition: "אין ציר זמן פתוח.",
    start_time: "זמן התחלה בציר הזמן",
    to_playhead: "ראש ניגון",
    to_playhead_hint: "להתחיל בראש הניגון",
    play_timeline: "לנגן את ציר הזמן בזמן ההקלטה",
    // Why Play timeline is held off: playback plays what the preview shows.
    play_timeline_other_preview: "התצוגה מציגה ציר זמן אחר.",
    // The work pill's line once the guard stopped playback.
    playback_guarded: "הניגון נעצר כדי להגן על ההקלטה",
    // Shown when Play timeline and System audio are both on.
    timeline_sound_note: "גם צליל ציר הזמן יוקלט.",
    // A placed take's name on the timeline until its file has one.
    take_untitled: "הקלטה",
    open_settings: "הגדרות הקלטה…",
    // "Requested": the key is registered only when the recording starts, and another app may hold it.
    stop_shortcut_label: "קיצור עצירה מבוקש",
    start: "התחלת הקלטה",
    cancel: "ביטול",
    stop: "עצירת ההקלטה",
    pause: "השהיית הקלטה",
    resume: "המשך הקלטה",
    starting: "מתחיל הקלטה…",
    finishing: "שומר הקלטה…",
    // The countdown between Start and the first recorded moment.
    starting_in: "מתחיל בעוד {{seconds}}",
    cancel_countdown: "ביטול הקלטה",
    // The floating control's lead during the countdown: "Starting · Monitor 1".
    control_starting: "מתחיל",
    settings_heading: "הקלטה",
    size: "גודל",
    size_hint: "מקור קטן מזה שומר את גודלו.",
    size_source: "גודל המקור",
    size_1080p: "1080p",
    size_720p: "720p",
    frame_rate: "קצב פריימים",
    fps: "\u2066{{fps}} fps\u2069",
    quality: "איכות",
    quality_hint: "איכות גבוהה יוצרת קבצים גדולים יותר.",
    quality_low: "נמוכה",
    quality_medium: "בינונית",
    quality_high: "גבוהה",
    countdown: "ספירה לאחור",
    countdown_off: "כבוי",
    countdown_seconds: "{{seconds}} שנ׳",
    countdown_hint: "סופר לאחור לפני ההקלטה. Esc או ביטול בזמן הספירה לא מקליטים כלום.",
    minimize: "מזעור Blink Editor כשמתחילה הקלטת מסך",
    minimize_hint: "עצירה בקיצור מחזירה את החלון.",
    float_control: "כפתור עצירה צף בזמן ההקלטה",
    float_control_hint: "נשאר מעל תוכנות אחרות ומחוץ להקלטה.",
    stop_shortcut_note: "קיצור העצירה להקלטה הבאה: {{keys}}. שינוי במקלדת.",
    stop_unavailable: "השתמשו בכפתור העצירה ב-Blink Editor. לא אושר קיצור מערכת.",
    failure_permission:
      "הקלטת מסך חסומה. אשרו ל-Blink Editor בהגדרות הפרטיות והפעילו מחדש.",
    failure_capture: "לא ניתן לקרוא את המסכים והחלונות.",
  },
  voiceover: {
    title: "קריינות",
    script: "תסריט",
    // Counter, always shown — an over-length script is refused here rather than
    // by the provider, so the number has to be visible before the limit is hit.
    script_count: "{{chars}} / {{max}} תווים",
    script_empty: "כתבו את הטקסט להקראה",
    script_too_long: "{{over}} מעל מגבלת {{max}} התווים לקריינות אחת",
    voice: "קול",
    track: "ערוץ",
    placement: "איפה להציב",
    placement_append: "אחרי כל השאר",
    placement_append_desc: "מתחיל ב-{{time}}, אחרי סוף ציר הזמן.",
    placement_playhead: "בראש הניגון",
    placement_playhead_desc: "מתחיל ב-{{time}}.",
    // Said before the button, not after the bill: this is the only entry in the
    // editor that spends money per use, and the cache is what makes a re-run of
    // the same script free.
    cost: "יצירת שמע חדש היא בקשה בתשלום. אותו תסריט וקול משתמשים בשמע שכבר נוצר, בלי עלות.",
    no_voices: "בחשבון אין קולות. הוסיפו אצל הספק ופתחו קריינות שוב.",
    cancel: "ביטול",
    confirm: "יצירה",
    running: "יוצר…",
  },
  // The Pauses section of the Attribute Panel. Its home is a panel section and
  // not a dialog because tuning a threshold is something a person does WHILE
  // looking at the waveform and playing the clip (spec Decision 3), so the copy
  // here has to work in a narrow column beside the timeline rather than in a
  // form with room for hints.
  //
  // The UI word is PAUSE on every line here: a stretch of quiet inside speech
  // is what the feature is about, and the old noun collided with mute. The one
  // exception is the slider end below, where the phrase names the sound itself.
  pauses: {
    preset: "תבנית",
    preset_modified: "{{name}} · שונה",
    presets_builtin: "תבניות מובנות",
    presets_personal: "התבניות שלי",
    presets_empty: "אין עדיין תבניות שמורות",
    presets_loading: "טוען תבניות…",
    preset_save_as: "שמירה כתבנית…",
    preset_update: "עדכון \"{{name}}\"",
    presets_manage: "ניהול תבניות…",
    presets_scope: "זמין בכל הפרויקטים. שינויים לא משפיעים על פרמטרים שכבר הוחלו.",
    preset_name: "שם התבנית",
    preset_values: "סף {{thresholdDb}} dB · הפסקה מינימלית {{minMs}} ms · להשאיר {{padMs}} ms בכל צד",
    preset_duplicate: "כבר קיימת תבנית בשם הזה.",
    preset_save: "שמירה",
    preset_cancel: "ביטול",
    preset_done: "סיום",
    preset_rename: "שינוי שם",
    preset_delete: "מחיקה",
    preset_rename_named: "שינוי שם \"{{name}}\"",
    preset_delete_named: "מחיקת \"{{name}}\"",
    preset_saved: "התבנית נשמרה",
    preset_deleted: "\"{{name}}\" נמחקה. הפרמטרים הנוכחיים לא השתנו.",
    preset_save_failed: "לא ניתן לשמור תבניות: {{reason}}",
    parameters_save_failed: "לא ניתן לזכור את הפרמטרים: {{reason}}",
    threshold_hint: "ערך נמוך מזהה רק שקט מאוד. ערך גבוה כולל יותר רעש רקע ואולי דיבור שקט.",
    noise_floor_pending: "רצפת רעש —",
    found_one: "נמצאה הפסקה אחת",
    found_other: "נמצאו {{count}} הפסקות",
    result_detail: "מסיר {{removed}} · נשאר {{result}}",
    seconds: "{{value}} שנ׳",
    detect_failed: "לא ניתן לזהות הפסקות",
    // Named on the delegating clip, so the user knows the numbers are not about
    // the picture they selected.
    delegated: "נמדד בשמע המקושר \"{{clip}}\"",
    // Starting points, not modes: each sets the threshold and the minimum and
    // then gets out of the way. Named for the RECORDING, because that is what
    // the user knows about their own material — a dB figure is not.
    preset_speech: "דיבור / פודקאסט",
    preset_noisy: "חדר רועש",
    preset_music: "מוזיקה / אווירה",
    // A readout rather than a fourth choice: it lights to say the two numbers
    // below are the user's own.
    preset_custom: "מותאם אישית",
    threshold: "סף",
    // Decibels and not amplitude, unlike the tool's own parameter: 0..1 is
    // linear on a logarithmic quantity, so one step of it is 6 dB at the bottom
    // of the range and 0.4 dB at the top. The section converts.
    db: "{{db}} dB",
    // Measured from the clip's own peaks, which is what makes Auto worth a
    // button: it knows something about this recording that the user does not.
    noise_floor: "רצפת רעש ≈ {{db}} dB",
    use_suggested: "להשתמש בהצעה",
    suggestion_hint: "קביעת הסף ל-{{db}} dB לפי רצפת הרעש וזיהוי מחדש.",
    suggestion_pending: "הצעה לסף תופיע אחרי מדידת צורת הגל.",
    min_length: "הפסקה מינימלית",
    min_length_hint: "השמע חייב להישאר מתחת לסף לפחות זמן כזה כדי להיחשב הפסקה.",
    // “Keep”, not “pad” or “trim”: the number is what SURVIVES on each side of a
    // pause, and a removal that erased them outright makes speech breathless.
    pad: "להשאיר בכל צד",
    pad_hint: "בהסרת הפסקות, נשאר זמן כזה בכל צד לחיתוך טבעי יותר. לא משפיע על סמני הפסקות.",
    unit_ms: "ms",
    // Three numbers and no list: nobody confirms forty rows one by one. WHERE
    // the pauses are is answered by the bands on the clip, how it sounds by the
    // audition, and what it costs by this line.
    summary_one: "הפסקה אחת · מסיר {{removed}} · תוצאה {{result}}",
    summary_other: "{{count}} הפסקות · מסיר {{removed}} · תוצאה {{result}}",
    none: "לא זוהו הפסקות בהגדרות הנוכחיות",
    detecting: "קורא את צורת הגל…",
    // A state, not a failure: on a fresh import the peaks are still being
    // generated, and the section retries by itself once they are.
    waiting_waveform: "ממתין לצורת הגל…",
    // “Result”, because what plays is the stitched OUTCOME of a removal and not
    // the clip as it stands.
    audition: "השמעת התוצאה",
    audition_stop: "עצירת ההשמעה",
    mark: "סימון הפסקות",
    marking: "מסמן…",
    remove: "הסרת הפסקות",
    removing: "מסיר…",
    // The parameters are remembered per project, so there has to be a way back.
    reset: "איפוס לברירות מחדל",
  },
  search: {
    placeholder: "חיפוש פקודות, מדיה, קליפים, כתוביות, תיאורים…",
    no_results: "אין תוצאות עבור \"{{query}}\"",
    group_command: "פקודות",
    group_media: "מדיה",
    group_group: "קבוצות",
    group_track: "ערוצים",
    group_clip: "קליפים",
    group_caption: "כתוביות",
    group_marker: "סמנים",
    group_description: "תיאורים",
    reveal_in_pool: "הצגה במאגר המדיה",
    unused: "לא בציר הזמן",
    missing_badge: "חסר",
    show_more: "הצגת {{count}} נוספים…",
  },
};

/** Hebrew also has a "two" plural form, which reads as the general one. Without
 *  it i18next would fall back to English for a count of 2. */
function addTwo(node: unknown): void {
  if (!node || typeof node !== "object") return;
  const record = node as Record<string, unknown>;
  for (const [key, value] of Object.entries(record)) {
    if (key.endsWith("_other")) record[`${key.slice(0, -6)}_two`] ??= value;
    else addTwo(value);
  }
}
addTwo(heIL);

export default heIL;
