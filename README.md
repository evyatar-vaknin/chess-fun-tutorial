# chess-fun-tutorial
A Fun Way to Learn How To Play Chess

משחק דפדפן שמלמד ילדים צעירים שחמט, כלי אחד בכל פעם. ההחלטות נמצאות ב-[docs/PLAN.md](docs/PLAN.md).

## מבנה

| נתיב | תוכן |
|---|---|
| `src/rules/levels.js` | השלבים, נתונים בלבד |
| `src/rules/engine.js` | החוקים ותגובת המחשב, בלי מסך |
| `src/web/` | המשחק בדפדפן |
| `build.mjs` | מרכיב קובץ HTML יחיד |
| `test/` | בדיקות לחוקים, לשלבים ולקובץ היחיד |

## הרצה

צריך Node.js 22 ומעלה. אין חבילות להתקין.

```sh
npm run build   # יוצר dist/chess.html, קובץ אחד שנפתח בלחיצה כפולה, בלי שרת
npm test
```

את `src/web/index.html` אי אפשר לפתוח בלחיצה כפולה, כי דפדפנים חוסמים מודולים בקובץ מקומי. לניסיון פותחים את `dist/chess.html`.
