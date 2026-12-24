# موقع nell

موقع ثابت (HTML + CSS + JavaScript) بدون أي مكتبات أو خطوة بناء. افتح `index.html` أو ارفع المجلد كما هو.

- `index.html` الرئيسية، `work.html` المشاريع، `about.html` عني، `contact.html` تواصل، `toffee-house.html` و`ur-cookies.html` و`soro.html` و`nell-identity.html` صفحات المشاريع
- وسائل التواصل: أول سطر في `js/site.js` داخل `CONTACT`. الخانة الفارغة لا تظهر في الموقع
- الألوان: أول `css/site.css` (النهار في `:root` والليل في `[data-light=off]`)، وألوان الزجاج المضلّع آخر `js/glass.js`
- النص الإنجليزي لكل عنصر في الخاصية `data-en`
- الخط: خط ثمانية Sans مع حروف swash، مدمج في `js/type.js`. ترخيصه يمنع نشر ملفات الخط نفسها، فلا تضع ملفات otf أو ttf في هذا المجلد أو المستودع
- حركة تمدد الشعار: `js/silk.js` (السطر `give[i]` يحدد أي أجزاء الخط تتمدد وكم)
