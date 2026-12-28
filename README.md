# National Palace

Bike er fuel tank er dokan: customer site, admin panel, order ar courier booking.
Stack: React (Next.js), Neon Postgres, Cloudflare R2, Vercel.

## Nijer computer e chalano

```
npm install
npm run dev
```

- Site: http://localhost:3000
- Admin: http://localhost:3000/admin (password `.env.local` file er `ADMIN_PASSWORD`)

Neon ba Cloudflare chara o cholbe. Tokhon data ar chobi `.data` folder e joma hoy.

## Live kora

Shob variable er naam `.env.example` e ache. Vercel e bosabe: Project > Settings > Environment Variables.

1. **GitHub**: ei folder ta ekta private repository te push korun. `.env.local` ar `.data` nije thekei bad thake.
2. **Neon**: neon.tech e project khulun, region Singapore (`vercel.json` e tokhon `sin1`; ekhonkar database Ohio te, tai `cle1`). Connect theke pooled connection string niye `DATABASE_URL` e din.
3. **Cloudflare R2**
   - R2 te ekta bucket banan, naam ta `R2_BUCKET`.
   - Bucket private thakbe, chobi site nijei dekhay. `R2_PUBLIC_URL` khali rakhun. Pore nijer domain bucket e jog korle sei address dite paren.
   - R2 > Manage API tokens > Object Read & Write token banan. Oikhan theke `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` ar `R2_ACCOUNT_ID`.
4. **Steadfast**: merchant panel er API page theke `STEADFAST_API_KEY` ar `STEADFAST_SECRET_KEY`.
5. **Admin**: live er jonno notun `ADMIN_PASSWORD` din. `SESSION_SECRET` banate:
   `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
6. **Vercel**: repository import kore variable gulo diye Deploy. Database er table deploy er somoy nije toiri hoy.

Vercel er free (Hobby) plan sudhu non-commercial kajer jonno. Dokan er jonno Pro plan lagbe.

## Live howar por

1. Admin > Setting: phone, WhatsApp, delivery charge, ferot er niyom.
2. Admin > Ponno: nijer tank jog korun. Notun database khali thake, nomuna lagle ek chape bosano ar mocha jay.
3. Nije ekta order diye courier porjonto dekhe nin.

## Order kivabe egoy

Notun > Confirm > Courier e > Delivered. Batil ba ferot hole stock nije fire ashe.
Steadfast charao "onno courier e diyechi" diye Pathao, RedX, Sundarban er tracking code rakha jay.

## Kothay ki ache

| Folder | Ki |
| --- | --- |
| `src/app/(shop)` | Customer er page |
| `src/app/admin` | Admin panel |
| `src/lib/orders.ts` | Order, stock ar status er niyom |
| `src/lib/courier.ts` | Steadfast API |
| `src/db/schema.ts` | Database er table. Bodlale `npm run db:generate` |
| `public/demo` | Nomuna 3D chobi, asol product na |
