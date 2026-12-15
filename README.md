# Lumière Jewelry

## 1. Төслийн зорилго

Lumière Jewelry нь хэрэглэгчийн хэв маяг, сонирхол, төсөвт тохирсон үнэт эдлэлийн бүтээгдэхүүнийг тест ашиглан санал болгодог онлайн дэлгүүр юм. Хэрэглэгч санал болгосон бүтээгдэхүүнүүдээс сонгон өөрийн хослолыг үүсгэх, хадгалах, сагсанд нэмж захиалга өгөх, QPay-ээр төлбөрөө төлөх боломжтой. Админ нь захиалга, бүтээгдэхүүн, асуулт, хэрэглэгчийг тусдаа самбараас удирдана.

"Ашигласан технологи:" React, Vite, Tailwind CSS, React Router, Supabase (Auth, Database, Edge Functions), Recharts, Vercel (байршуулалт).
"Сайтын хаяг:" https://jewelry-store-eta-livid.vercel.app

## 2. Суулгах заавар

### 1. Төслийг татах

git clone https://github.com/b23fa1241-cmyk/Jewelry-store.git
cd Jewelry-store

### 2. Supabase тохируулах

Supabase дээр төсөл үүсгээд SQL Editor хэсэгт дараах файлуудыг дарааллаар ажиллуулна.

1. `supabase/schema.sql`
2. `supabase/seed.sql`

Төлбөрийн Edge Function-уудыг (`create-invoice`, `check-invoice`, webhook) Supabase → Edge Functions хэсэгт байршуулж, дээрх secrets-ийг тохируулна. Webhook функцийн "Verify JWT"-ийг унтраана (gateway нь Supabase token илгээдэггүй, HMAC гарын үсгээр хамгаалагдана). Бусад функц дээр асаалттай байна.

### 3. Орчны хувьсагч тохируулах

`.env.example` файлыг `.env` болгон хуулж, Supabase-ийн Project URL болон `anon` key-г тохируулна.

VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=

`service_role` түлхүүрийг frontend дээр хэзээ ч бүү ашигла. `.env` файл GitHub руу орохгүй байх ёстой (`.gitignore` дотор байгаа эсэхийг шалгана).

### 4. Төслийг ажиллуулах

npm install
npm run dev

Хөтөч дээр http://localhost:5173 хаягаар нээнэ.

### 5. Админ эрх тохируулах

Бүртгүүлсний дараа `seed.sql` файлын доод хэсэгт байгаа `UPDATE` query-д өөрийн имэйлийг тохируулж Supabase SQL Editor дээр ажиллуулна. Админаар нэвтэрвэл шууд `/admin` хэсэг нээгдэнэ.

## 6. Vercel дээр байршуулах

1. Төслөө GitHub руу оруулна.
2. vercel.com дээр "Add New → Project" дарж репогоо сонгоно (Framework: Vite).
3. "Environment Variables" хэсэгт `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`-г нэмнэ.
4. Төслийн үндсэн хавтаст `vercel.json` байх ёстой (React Router-ийн хуудсууд refresh хийхэд 404 өгөхгүй):

{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}

5. Supabase → "Authentication → URL Configuration" дээр "Site URL"-д Vercel хаягаа тавьж, "Redirect URLs"-д `https://<таны-хаяг>.vercel.app/"` болон `http://localhost:5173/"`-ийг нэмнэ (нууц үг сэргээх линк зөв ажиллахад шаардлагатай).

`main` branch руу `git push` хийх бүрт Vercel автоматаар дахин байршуулна.