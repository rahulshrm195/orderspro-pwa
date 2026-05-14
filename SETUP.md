# OrdersPro — Setup Guide
v1.0.0 · Firebase: orderspro-appcentrik

---

## Step 1 — Firestore Setup

1. Go to https://console.firebase.google.com → project `orderspro-appcentrik`
2. **Firestore Database** → Create database → Start in **test mode**
3. **Authentication** → Sign-in method → Enable **Email/Password**

---

## Step 2 — Deploy Firestore Rules

1. In Firebase Console → Firestore → **Rules** tab
2. Paste the contents of `firestore.rules` and click **Publish**

---

## Step 3 — Create Super Admin user

1. Firebase Console → Authentication → **Add user**
   - Email: `rahul@appcentrik.in` (or your email)
   - Password: your secure password
2. Copy the **UID** shown in the users list
3. In Firestore → **users** collection → **Add document**
   - Document ID: (paste the UID)
   - Fields:
     ```
     role      : "superadmin"   (string)
     email     : "rahul@appcentrik.in"  (string)
     name      : "Rahul"  (string)
     tenantId  : ""  (string, leave empty)
     createdAt : (server timestamp)
     ```
4. In `index.html`, find this line and replace the placeholder with your UID:
   ```
   const SUPER_ADMIN_UID = "SUPER_ADMIN_UID_PLACEHOLDER";
   ```
   Replace with: `const SUPER_ADMIN_UID = "abc123youruid";`

---

## Step 4 — Deploy to GitHub + Cloudflare Pages

1. Create GitHub repo: `orderspro-pwa`
2. Upload: `index.html`, `manifest.json`, `sw.js`
3. Add placeholder icons (192×192 and 512×512 PNGs) named `icon-192.png` and `icon-512.png`
4. Connect repo to Cloudflare Pages
5. Point domain `orderspro.appcentrik.in` to Cloudflare Pages

---

## Step 5 — Onboarding a new tenant (your workflow)

1. Sign in as Super Admin
2. Go to **Tenants** tab → **+ New Tenant**
3. Fill: Business Name, Owner Name, Owner Email, Temporary Password, Plan
4. Click **Create Tenant** — this creates:
   - A `tenants/{tenantId}` document in Firestore
   - A `pending_users/{email}` record with temp credentials
5. **Then manually** go to Firebase Console → Authentication → Add user
   - Use the exact email and temp password you entered
   - Copy the new UID
6. Create `users/{uid}` document in Firestore:
   ```
   role     : "admin"
   tenantId : (the tenantId from step 4)
   email    : owner's email
   name     : owner's name
   createdAt: (timestamp)
   ```
7. Share with client: URL + email + temp password
8. Client logs in, sees their own orders app with their business name

---

## Data Structure Reference

```
Firestore
├── users/
│   └── {uid}
│       ├── role: "superadmin" | "admin" | "staff"
│       ├── tenantId: "..." (empty for superadmin)
│       ├── email, name, createdAt
│
├── tenants/
│   └── {tenantId}
│       ├── name, ownerEmail, ownerName
│       ├── plan: "trial" | "active" | "suspended"
│       ├── createdAt, createdBy
│       └── orders/
│           └── {orderId}
│               ├── customer, phone, item, notes
│               ├── status, deliveryDate
│               ├── amount, advance
│               ├── items[] (name, qty, unit, l, b, w)
│               ├── activityLog[] (text, timestamp, by)
│               └── createdAt, updatedAt
│
└── pending_users/
    └── {email}
        ├── tenantId, role, name
        └── tempPassword, createdAt
```

---

## Adding Staff for a Tenant

1. Firebase Console → Authentication → Add user (staff email + password)
2. Copy new UID
3. Create `users/{uid}`:
   ```
   role     : "staff"
   tenantId : (same as their admin's tenantId)
   email    : staff email
   name     : staff name
   ```
4. Staff can log in and view/update order status

---

## Role Permissions Summary

| Action              | Super Admin | Tenant Admin | Staff |
|---------------------|-------------|--------------|-------|
| Create tenant       | ✅          | ❌           | ❌    |
| Suspend tenant      | ✅          | ❌           | ❌    |
| Create order        | ✅          | ✅           | ❌    |
| Edit order          | ✅          | ✅           | ❌    |
| Delete order        | ✅          | ✅           | ❌    |
| Update status       | ✅          | ✅           | ✅    |
| Add activity note   | ✅          | ✅           | ✅    |
| View orders         | ✅          | ✅           | ✅    |
