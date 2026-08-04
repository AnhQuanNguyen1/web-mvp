# Deploy Roomie.vn cong khai bang Render Free + Supabase Free

Muc tieu: web co link public, nguoi khac vao dang bai/upload anh-video duoc, du lieu van con khi may ca nhan tat.

## Kien truc hien tai

- Render Free: chay Node server va frontend.
- Supabase Free: luu database va file upload.
- Local fallback: neu khong co bien moi truong Supabase, app van chay bang file `data/roomie-db.json` va thu muc `uploads/` tren may.

## 1. Tao Supabase project

1. Vao https://supabase.com
2. Tao project moi.
3. Vao **SQL Editor**.
4. Copy noi dung file `supabase/schema.sql` va bam **Run**.

File SQL se tao:

- Bang `public.roomie_state` de luu toan bo du lieu demo dang JSONB.
- Bucket `roomie-media` de luu anh/video upload.

## 2. Lay Supabase env

Trong Supabase Dashboard:

1. Vao **Project Settings** -> **API**.
2. Copy:
   - `Project URL`
   - `service_role key`

Can than: `service_role key` la secret, khong dua len GitHub, khong gui cong khai.

## 3. Deploy tren Render

1. Vao Render Dashboard.
2. Chon **New +** -> **Blueprint**.
3. Chon repo GitHub `AnhQuanNguyen1/web-mvp`.
4. Render se doc `render.yaml`.
5. Khi Render hoi env vars, dien:

```text
SUPABASE_URL=<Project URL cua Supabase>
SUPABASE_SERVICE_ROLE_KEY=<service_role key cua Supabase>
SUPABASE_BUCKET=roomie-media
NODE_ENV=production
```

Neu ban da co bien `NEXT_PUBLIC_SUPABASE_URL`, backend cung chap nhan bien do thay cho `SUPABASE_URL`. Tuy nhien `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` khong du quyen cho backend nay; van can `SUPABASE_SERVICE_ROLE_KEY` trong Render env.

`render.yaml` da cau hinh `plan: free`, nen khong can Persistent Disk.

## 4. Link public

Ten service hien la `roomie-mvp`, link Render du kien:

```text
https://roomie-mvp.onrender.com
```

Neu Render cho doi ten service, ban co the dat ten chung chung hon:

```text
roomie-ha-noi
tim-phong-roomie
phongtro-mvp
```

Link public se khong co ten GitHub cua ban.

## 5. Kiem tra sau deploy

Mo:

```text
https://ten-web-cua-ban.onrender.com/api/health
```

Neu thanh cong, response co dang:

```json
{
  "ok": true,
  "service": "roomie-api",
  "storage": "supabase"
}
```

Sau do test:

1. Dang ky/dang nhap thu.
2. Dang mot tin moi co anh.
3. Refresh web va tim lai tin vua dang.
4. Mo bang dien thoai hoac may khac.
5. Tat may ca nhan, link Render van vao duoc.

## Ghi chu quan trong

- Render Free co the ngu sau mot thoi gian khong ai vao; lan mo dau se cham hon.
- Supabase Free van co gioi han dung luong va bandwidth, nhung du cho demo/MVP lop hoc.
- App hien van la MVP demo, chua co auth/mat khau production thuc su.
