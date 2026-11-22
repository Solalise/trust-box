# Infrastructure

- Frontend: Vercel
- API: Render 또는 Cloud Run
- Auth/DB: Supabase
- Storage: Cloudflare R2(S3 호환)

실제 배포 설정과 비밀값은 PM이 관리한다. 인프라 코드는 운영 계정·토큰·버킷 식별자를 포함해서는 안 된다.
