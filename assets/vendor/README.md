ספריות שהמשחקים צריכים, שמורות באתר עצמו כדי שיעבדו גם כשסינון חוסם אתרים אחרים.

- three-r128.min.js, three-160.module.min.js - three.js (MIT), מחבילות npm three@0.128.0 ו-three@0.160.0
- tone-14.8.49.js - Tone.js (MIT), npm tone@14.8.49
- css/fontawesome.min.css, webfonts/ - Font Awesome Free 6.5.1 (CC BY 4.0, SIL OFL 1.1, MIT)
- css/tw-*.css - עיצוב Tailwind 3.4.17 (MIT), נבנה מקבצי הדפים עצמם. הדפים ממשיכים לטעון גם את cdn.tailwindcss.com, ולכן מחלקות חדשות יעבדו גם בלי לבנות מחדש. בנייה: npx tailwindcss@3.4.17 -i in.css -o tw-NAME.css --minify --content PAGE.html
- pptx/pptx.min.js - הצגת מצגת פאוורפוינט בדפדפן: @aiden0z/pptx-renderer 1.4.0 (Apache-2.0) עם jszip ו-echarts. נבנה ב-esbuild (iife, globalName PptxRenderer, external pdfjs-dist), עם תיקון קטן לטבלאות מימין לשמאל: tblPr rtl="1" → direction:rtl לטבלה, ו-ltr לתאים. רישיונות: pptx/LICENSES.txt
