/* Shared helpers: Supabase client, auth, header/footer, demo data, API layer */
(function () {
  const C = window.APP_CONFIG || {};
  const DEMO = !C.SUPABASE_URL || !C.SUPABASE_ANON_KEY;
  // Two separate logins: the shop (members) and the admin page (owner + staff) each keep their
  // own session, so signing in or out on one never affects the other.
  const AREA = window.APP_AREA === "admin" ? "admin" : "shop";
  const sb = DEMO ? null : window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, {
    auth: { storageKey: AREA === "admin" ? "toybuddies-admin-session" : "toybuddies-member-session", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });

  // ---------- small utils ----------
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (n) => n == null || n === "" ? "Price on request" :
    `${C.CURRENCY || "AED"} ${Number(n).toLocaleString("en-AE", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
  const debounce = (fn, ms = 300) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

  function toast(msg, isErr = false) {
    let t = $("#toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; document.body.appendChild(t); }
    t.textContent = msg; t.className = isErr ? "err show" : "show";
    clearTimeout(t._h); t._h = setTimeout(() => (t.className = isErr ? "err" : ""), 3200);
  }

  // Placeholder art when a figure has no photo (also used by demo data)
  const PALETTE = [["#FBE3E1", "#D3202A"], ["#DDEBF7", "#14365F"], ["#FCEFC2", "#9E1219"], ["#DFF1E3", "#2E8B3E"], ["#FDE6D2", "#E07A1F"], ["#E3F3FB", "#1F7FB5"]];
  function placeholder(name = "?", i = 0) {
    const [bg, fg] = PALETTE[Math.abs(i) % PALETTE.length];
    const initials = esc(name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase());
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 300'><rect width='300' height='300' fill='${bg}'/>
      <circle cx='150' cy='300' r='150' fill='${fg}' opacity='.18'/>
      <g fill='${fg}' opacity='.9'><circle cx='150' cy='92' r='34'/><path d='M104 140 h92 l18 80 h-26 l-6 60 h-64 l-6-60 h-26z'/></g></svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
  const imgOf = (p, i = 0) => p?.image_url || placeholder(p?.name, i);

  // ---------- Demo data (only when Supabase isn't configured) ----------
  const D = { user: null, isAdmin: true, categories: [], products: [], auctions: [], bids: [], offers: [], profiles: [] };
  if (DEMO) {
    const cats = ["Shonen Heroes", "Mecha & Robots", "Nendoroid / Chibi", "Scale Figures", "Prize Figures", "Limited Editions"];
    D.categories = cats.map((n, i) => ({ id: "c" + i, name: n, description: "", sort_order: i }));
    const series = ["Pirate Saga", "Ninja Chronicles", "Dragon Fighters", "Titan Wars", "Demon Blade", "Hero Academy", "Spirit Hunters", "Mobile Armor"];
    const brands = ["Bandai Spirits", "Good Smile", "Banpresto", "Kotobukiya", "MegaHouse", "Max Factory"];
    const scales = ["1/7", "1/8", "Nendoroid", "Figma", "1/6", "Non-scale"];
    const names = ["Captain of the Sea", "Swordsman Three Blades", "Navigator Storm", "Sniper of the South", "Cook Black Leg", "Doctor Reindeer", "Shadow Ninja", "Fox Spirit Kid", "Saiyan Warrior", "Scout Regiment Captain", "Flame Pillar", "Water Breather", "Quirkless Hero", "Ice-Fire Prodigy", "Hunter Exam Rookie", "Gundam RX Custom", "Titan Shifter", "Sorcerer Supreme", "Cursed Vessel", "Sky Island Priest"];
    for (let i = 0; i < 64; i++) {
      const n = names[i % names.length] + (i >= names.length ? ` Ver. ${Math.floor(i / names.length) + 1}` : "");
      D.products.push({
        id: "p" + i, name: n, series: series[i % series.length], brand: brands[i % brands.length], scale: scales[i % scales.length],
        condition: i % 5 === 0 ? "Pre-owned - Boxed" : "New - Sealed", price: i % 9 === 0 ? null : 120 + ((i * 37) % 900),
        stock: i % 11 === 0 ? 0 : 1 + (i % 3), description: "Highly detailed collectible figure with display base. Authentic product, ships across the UAE.",
        image_url: null, category_id: "c" + (i % cats.length), is_published: true, accept_offers: i % 7 === 3, min_offer: i % 7 === 3 ? 100 : null,
        created_at: new Date(Date.now() - i * 86400000).toISOString(),
      });
    }
    const now = Date.now();
    D.auctions = [
      { id: "a1", product_id: "p2", start_price: 300, min_increment: 20, starts_at: new Date(now - 3600e3).toISOString(), ends_at: new Date(now + 2 * 3600e3 + 125e3).toISOString(), current_bid: 420, current_bidder: "u9", bid_count: 5, cancelled: false },
      { id: "a2", product_id: "p8", start_price: 150, min_increment: 10, starts_at: new Date(now - 7200e3).toISOString(), ends_at: new Date(now + 90e3).toISOString(), current_bid: 210, current_bidder: "u8", bid_count: 4, cancelled: false },
      { id: "a3", product_id: "p15", start_price: 800, min_increment: 50, starts_at: new Date(now - 3600e3).toISOString(), ends_at: new Date(now + 26 * 3600e3).toISOString(), current_bid: null, current_bidder: null, bid_count: 0, cancelled: false },
      { id: "a4", product_id: "p21", start_price: 200, min_increment: 10, starts_at: new Date(now - 5 * 86400e3).toISOString(), ends_at: new Date(now - 86400e3).toISOString(), current_bid: 340, current_bidder: "u8", bid_count: 9, cancelled: false },
    ];
    D.bids = [
      { id: "b1", auction_id: "a1", bidder_name: "R***o", amount: 420, created_at: new Date(now - 600e3).toISOString(), user_id: "u9" },
      { id: "b2", auction_id: "a1", bidder_name: "M***a", amount: 380, created_at: new Date(now - 1600e3).toISOString(), user_id: "u8" },
      { id: "b3", auction_id: "a2", bidder_name: "M***a", amount: 210, created_at: new Date(now - 300e3).toISOString(), user_id: "u8" },
    ];
    D.profiles = [{ id: "u8", email: "mira@example.com", display_name: "Mira", phone: "0501234567" }, { id: "u9", email: "rico@example.com", display_name: "Rico", phone: "0559876543" }];
    D.offers = [{ id: "o1", product_id: "p3", user_id: "u9", amount: 260, message: "Can pick up in JLT", status: "pending", created_at: new Date(now - 7200e3).toISOString() }];
  }
  const byId = (arr, id) => arr.find((x) => x.id === id);
  const withProduct = (row) => ({ ...row, product: byId(D.products, row.product_id) });
  const withProfile = (row, key = "user_id") => ({ ...row, profile: byId(D.profiles, row[key]) || null });
  const uid = () => Math.random().toString(36).slice(2, 10);
  const err = (e) => { if (e) throw new Error(e.message || String(e)); };

  // ---------- Auth ----------
  const auth = {
    async user() {
      if (DEMO) return D.user;
      const { data } = await sb.auth.getSession();
      return data.session?.user || null;
    },
    async signUp(email, password, display_name, phone) {
      if (DEMO) { D.user = { id: "demo-user", email }; D.profiles.push({ id: "demo-user", email, display_name, phone }); return; }
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { display_name, phone }, emailRedirectTo: location.href } });
      err(error);
      return data;
    },
    async signIn(email, password) {
      if (DEMO) { D.user = { id: "demo-user", email }; if (!byId(D.profiles, "demo-user")) D.profiles.push({ id: "demo-user", email, display_name: email.split("@")[0] }); return; }
      const { error } = await sb.auth.signInWithPassword({ email, password }); err(error);
    },
    async resetPassword(email) {
      if (DEMO) return;
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }); err(error);
    },
    async updatePassword(password) {
      if (DEMO) return;
      const { error } = await sb.auth.updateUser({ password }); err(error);
    },
    async signOut() { if (DEMO) { D.user = null; return; } await sb.auth.signOut(); },
    async isAdmin() {
      if (DEMO) return !!D.user;
      const u = await auth.user(); if (!u) return false;
      const { data } = await sb.from("admins").select("user_id").eq("user_id", u.id).maybeSingle();
      return !!data;
    },
    onChange(cb) { if (!DEMO) sb.auth.onAuthStateChange(() => cb()); },
  };

  // ---------- Public API ----------
  const api = {
    async categories() {
      if (DEMO) return [...D.categories].sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
      const { data, error } = await sb.from("categories").select("*").order("sort_order").order("name"); err(error); return data;
    },
    async products({ q = "", cat = "", sort = "new", page = 1, size = C.PAGE_SIZE || 24, admin = false } = {}) {
      if (DEMO) {
        let rows = D.products.filter((p) => admin || p.is_published);
        if (cat) rows = rows.filter((p) => p.category_id === cat);
        if (q) { const s = q.toLowerCase(); rows = rows.filter((p) => [p.name, p.series, p.brand].join(" ").toLowerCase().includes(s)); }
        rows = sortRows(rows, sort);
        return { rows: rows.slice((page - 1) * size, page * size), count: rows.length };
      }
      let qy = sb.from("products").select("*, category:categories(name)", { count: "exact" });
      if (!admin) qy = qy.eq("is_published", true);
      if (cat) qy = qy.eq("category_id", cat);
      if (q) { const s = q.replace(/[%,()]/g, " ").trim(); qy = qy.or(`name.ilike.%${s}%,series.ilike.%${s}%,brand.ilike.%${s}%`); }
      if (sort === "price_asc") qy = qy.order("price", { ascending: true, nullsFirst: false });
      else if (sort === "price_desc") qy = qy.order("price", { ascending: false, nullsFirst: false });
      else if (sort === "name") qy = qy.order("name");
      else qy = qy.order("created_at", { ascending: false });
      const from = (page - 1) * size;
      const { data, count, error } = await qy.range(from, from + size - 1); err(error);
      return { rows: data, count };
    },
    async auctions() {
      if (DEMO) return D.auctions.filter((a) => !a.cancelled).map(withProduct);
      const since = new Date(Date.now() - 7 * 86400e3).toISOString();
      const { data, error } = await sb.from("auctions").select("*, product:products(id,name,series,brand,scale,condition,image_url,description)")
        .eq("cancelled", false).gte("ends_at", since).order("ends_at"); err(error); return data;
    },
    async bids(auctionId, limit = 15) {
      if (DEMO) return D.bids.filter((b) => b.auction_id === auctionId).sort((a, b) => b.amount - a.amount).slice(0, limit);
      const { data, error } = await sb.from("bids").select("id,bidder_name,amount,created_at").eq("auction_id", auctionId)
        .order("amount", { ascending: false }).limit(limit); err(error); return data;
    },
    async placeBid(auctionId, amount) {
      if (DEMO) {
        if (!D.user) throw new Error("Please sign in to bid");
        const a = byId(D.auctions, auctionId);
        if (Date.now() >= new Date(a.ends_at)) throw new Error("This auction is not open for bids");
        if (a.current_bidder === D.user.id) throw new Error("You are already the highest bidder");
        const min = a.current_bid != null ? a.current_bid + a.min_increment : a.start_price;
        if (amount < min) throw new Error(`Your bid must be at least ${money(min)}`);
        const name = (byId(D.profiles, D.user.id)?.display_name || "Bidder");
        D.bids.push({ id: uid(), auction_id: auctionId, user_id: D.user.id, bidder_name: name[0] + "***" + (name.length > 2 ? name.slice(-1) : ""), amount, created_at: new Date().toISOString() });
        Object.assign(a, { current_bid: amount, current_bidder: D.user.id, bid_count: a.bid_count + 1 });
        if (new Date(a.ends_at) - Date.now() < 120e3) a.ends_at = new Date(Date.now() + 120e3).toISOString();
        return a;
      }
      const { data, error } = await sb.rpc("place_bid", { p_auction: auctionId, p_amount: amount }); err(error); return data;
    },
    async offerProducts() {
      if (DEMO) return D.products.filter((p) => p.accept_offers && p.is_published);
      const { data, error } = await sb.from("products").select("*").eq("accept_offers", true).eq("is_published", true).order("created_at", { ascending: false }); err(error); return data;
    },
    async myOffers() {
      const u = await auth.user(); if (!u) return [];
      if (DEMO) return D.offers.filter((o) => o.user_id === u.id).map(withProduct);
      const { data, error } = await sb.from("offers").select("*, product:products(name)").eq("user_id", u.id).order("created_at", { ascending: false }); err(error); return data;
    },
    async submitOffer(product_id, amount, message) {
      const u = await auth.user(); if (!u) throw new Error("Please sign in to make an offer");
      if (DEMO) { D.offers.push({ id: uid(), product_id, user_id: u.id, amount, message, status: "pending", created_at: new Date().toISOString() }); return; }
      const { error } = await sb.from("offers").insert({ product_id, user_id: u.id, amount, message });
      if (error && /row-level security/i.test(error.message)) throw new Error("Offer is below the minimum, or this figure no longer accepts offers.");
      err(error);
    },
    async withdrawOffer(id) {
      if (DEMO) { byId(D.offers, id).status = "withdrawn"; return; }
      const { error } = await sb.from("offers").update({ status: "withdrawn" }).eq("id", id); err(error);
    },
    subscribeAuctions(cb) {
      if (DEMO) return;
      sb.channel("auctions-live").on("postgres_changes", { event: "*", schema: "public", table: "auctions" }, cb).subscribe();
    },
  };
  function sortRows(rows, sort) {
    const r = [...rows];
    if (sort === "price_asc") r.sort((a, b) => (a.price ?? 1e12) - (b.price ?? 1e12));
    else if (sort === "price_desc") r.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    else if (sort === "name") r.sort((a, b) => a.name.localeCompare(b.name));
    else r.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return r;
  }

  // ---------- Admin API ----------
  const admin = {
    async saveCategory(row) {
      if (DEMO) { if (row.id) Object.assign(byId(D.categories, row.id), row); else D.categories.push({ ...row, id: uid() }); return; }
      const { error } = row.id ? await sb.from("categories").update(row).eq("id", row.id) : await sb.from("categories").insert(row);
      if (error?.code === "23505") throw new Error("A category with that name already exists"); err(error);
    },
    async deleteCategory(id) {
      if (DEMO) { D.categories = D.categories.filter((c) => c.id !== id); D.products.forEach((p) => { if (p.category_id === id) p.category_id = null; }); return; }
      const { error } = await sb.from("categories").delete().eq("id", id); err(error);
    },
    async categoryCounts() {
      if (DEMO) { const m = {}; D.products.forEach((p) => (m[p.category_id] = (m[p.category_id] || 0) + 1)); return m; }
      const { data, error } = await sb.from("products").select("category_id"); err(error);
      const m = {}; data.forEach((p) => (m[p.category_id] = (m[p.category_id] || 0) + 1)); return m;
    },
    async saveProduct(row) {
      if (DEMO) { if (row.id) Object.assign(byId(D.products, row.id), row); else D.products.unshift({ ...row, id: uid(), created_at: new Date().toISOString() }); return; }
      const { error } = row.id ? await sb.from("products").update(row).eq("id", row.id) : await sb.from("products").insert(row); err(error);
    },
    async deleteProduct(id) {
      if (DEMO) { D.products = D.products.filter((p) => p.id !== id); D.auctions = D.auctions.filter((a) => a.product_id !== id); return; }
      const { error } = await sb.from("products").delete().eq("id", id); err(error);
    },
    async uploadImage(file) {
      // Shrink every photo before it's stored: max 1400 px, WebP, ~350 KB (see photo-editor.js "item" preset).
      const { ensureOptimised } = await import("./photo-editor.js");
      const blob = await ensureOptimised(file, "item");
      if (DEMO) return await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob); });
      const ext = blob.type === "image/webp" ? "webp" : "jpg";
      const path = `${new Date().getFullYear()}/${crypto.randomUUID()}.${ext}`;
      const { error } = await sb.storage.from("figures").upload(path, blob, { contentType: blob.type, cacheControl: "31536000", upsert: false }); err(error);
      return sb.storage.from("figures").getPublicUrl(path).data.publicUrl;
    },
    async allAuctions() {
      if (DEMO) return D.auctions.map((a) => withProfile(withProduct(a), "current_bidder")).sort((a, b) => new Date(b.ends_at) - new Date(a.ends_at));
      const { data, error } = await sb.from("auctions").select("*, product:products(name,image_url), profile:profiles!auctions_current_bidder_fkey(display_name,email,phone)")
        .order("ends_at", { ascending: false }); err(error); return data;
    },
    async saveAuction(row) {
      if (DEMO) { if (row.id) Object.assign(byId(D.auctions, row.id), row); else D.auctions.push({ ...row, id: uid(), current_bid: null, current_bidder: null, bid_count: 0, cancelled: false }); return; }
      const { error } = row.id ? await sb.from("auctions").update(row).eq("id", row.id) : await sb.from("auctions").insert(row); err(error);
    },
    async deleteAuction(id) {
      if (DEMO) { D.auctions = D.auctions.filter((a) => a.id !== id); return; }
      const { error } = await sb.from("auctions").delete().eq("id", id); err(error);
    },
    async allBids(auctionId) {
      if (DEMO) return D.bids.filter((b) => b.auction_id === auctionId).map((b) => withProfile(b)).sort((a, b) => b.amount - a.amount);
      const { data, error } = await sb.from("bids").select("*, profile:profiles(display_name,email,phone)").eq("auction_id", auctionId).order("amount", { ascending: false }); err(error); return data;
    },
    async allOffers() {
      if (DEMO) return D.offers.map((o) => withProfile(withProduct(o))).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      const { data, error } = await sb.from("offers").select("*, product:products(name,image_url,price), profile:profiles(display_name,email,phone)").order("created_at", { ascending: false }); err(error); return data;
    },
    async setOfferStatus(id, status) {
      if (DEMO) { byId(D.offers, id).status = status; return; }
      const { error } = await sb.from("offers").update({ status }).eq("id", id); err(error);
    },
    async users() {
      if (DEMO) {
        const admins = D.adminIds || (D.adminIds = new Set(["demo-user"]));
        return D.profiles.map((u) => ({ ...u, is_admin: admins.has(u.id), is_blocked: !!u.is_blocked,
          bids: D.bids.filter((b) => b.user_id === u.id).length, offers: D.offers.filter((o) => o.user_id === u.id).length,
          wins: D.auctions.filter((a) => a.current_bidder === u.id && new Date(a.ends_at) < Date.now()).length }));
      }
      const [p, a, b, o, w] = await Promise.all([
        sb.from("profiles").select("*").order("created_at", { ascending: false }),
        sb.from("admins").select("user_id"),
        sb.from("bids").select("user_id"),
        sb.from("offers").select("user_id"),
        sb.from("auctions").select("current_bidder").lt("ends_at", new Date().toISOString()).eq("cancelled", false),
      ]);
      [p, a, b, o, w].forEach((r) => err(r.error));
      const count = (rows, key) => rows.reduce((m, r) => ((m[r[key]] = (m[r[key]] || 0) + 1), m), {});
      const admins = new Set(a.data.map((x) => x.user_id)), bc = count(b.data, "user_id"), oc = count(o.data, "user_id"), wc = count(w.data, "current_bidder");
      return p.data.map((u) => ({ ...u, is_admin: admins.has(u.id), bids: bc[u.id] || 0, offers: oc[u.id] || 0, wins: wc[u.id] || 0 }));
    },
    async setBlocked(id, is_blocked) {
      if (DEMO) { byId(D.profiles, id).is_blocked = is_blocked; return; }
      const { error } = await sb.from("profiles").update({ is_blocked }).eq("id", id); err(error);
    },
    async hasAdmins() {
      if (DEMO) return true;
      const { data, error } = await sb.rpc("has_admins"); err(error); return !!data;
    },
    async claimFirstAdmin() {
      if (DEMO) return;
      const { error } = await sb.rpc("claim_first_admin"); err(error);
    },
    async addAdminByEmail(email) {
      if (DEMO) { const u = D.profiles.find((x) => x.email === email); if (u) { D.adminIds = D.adminIds || new Set(["demo-user"]); D.adminIds.add(u.id); return "added"; } (D.invites = D.invites || []).push({ email, created_at: new Date().toISOString() }); return "invited"; }
      const { data, error } = await sb.rpc("add_admin_by_email", { p_email: email }); err(error); return data;
    },
    async invites() {
      if (DEMO) return D.invites || [];
      const { data, error } = await sb.from("admin_invites").select("*").order("created_at", { ascending: false }); err(error); return data;
    },
    async cancelInvite(email) {
      if (DEMO) { D.invites = (D.invites || []).filter((i) => i.email !== email); return; }
      const { error } = await sb.from("admin_invites").delete().eq("email", email); err(error);
    },
    async setAdmin(id, on) {
      if (DEMO) { D.adminIds = D.adminIds || new Set(["demo-user"]); on ? D.adminIds.add(id) : D.adminIds.delete(id); return; }
      const { error } = on ? await sb.from("admins").insert({ user_id: id }) : await sb.from("admins").delete().eq("user_id", id); err(error);
    },
    async productOptions() {
      if (DEMO) return D.products.map((p) => ({ id: p.id, name: p.name }));
      const { data, error } = await sb.from("products").select("id,name").order("name"); err(error); return data;
    },
  };

  // ---------- Gallery ----------
  // Photos live in Storage (figures/gallery/...); their order and captions live in a small list file
  // next to them (figures/gallery/gallery.json). No database table or SQL is needed.
  const GALLERY_LIST = "gallery/gallery.json";
  const GALLERY_OUT = { max: 1400, target: 220 * 1024 };   // ~220 KB each: 270 photos ~ 60 MB instead of ~380 MB
  const NEUTRAL_LOOK = { warmth: 0, bright: 0, vibrance: 0 }; // gallery photos are already edited: don't re-warm them
  const gallery = {
    OUT: GALLERY_OUT, LOOK: NEUTRAL_LOOK,
    async list() {
      if (DEMO) return D.gallery || (D.gallery = [1, 2, 3, 4, 5].map((n) => ({ path: `demo-${n}`, url: `assets/img/figures/figure-0${n}.webp`, caption: "", src: "" })));
      const { data, error } = await sb.storage.from("figures").download(GALLERY_LIST);
      if (error || !data) return [];   // no gallery yet
      try { const j = JSON.parse(await data.text()); return Array.isArray(j.items) ? j.items : []; } catch { return []; }
    },
    async save(items) {
      if (DEMO) { D.gallery = items; return; }
      const body = new Blob([JSON.stringify({ updated: new Date().toISOString(), items })], { type: "application/json" });
      const { error } = await sb.storage.from("figures").upload(GALLERY_LIST, body, { upsert: true, contentType: "application/json", cacheControl: "0" }); err(error);
    },
    // Shrink a photo before it's stored (no-op if it already came out of the photo editor).
    async optimise(fileOrBlob) {
      const pe = await import("./photo-editor.js");
      return pe.ensureOptimised(fileOrBlob, GALLERY_OUT, NEUTRAL_LOOK);
    },
    async upload(blob) {
      const ext = blob.type === "image/webp" ? "webp" : "jpg";
      const path = `gallery/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      if (DEMO) return { path, url: URL.createObjectURL(blob), w: blob.w, h: blob.h, size: blob.size };
      const { error } = await sb.storage.from("figures").upload(path, blob, { contentType: blob.type, cacheControl: "31536000", upsert: false }); err(error);
      return { path, url: sb.storage.from("figures").getPublicUrl(path).data.publicUrl, w: blob.w, h: blob.h, size: blob.size };
    },
    async remove(paths) {
      paths = paths.filter((p) => p && p.startsWith("gallery/"));
      if (DEMO || !paths.length) return;
      const { error } = await sb.storage.from("figures").remove(paths); err(error);
    },
  };

  // ---------- Layout ----------
  function renderChrome(active) {
    const head = document.createElement("header");
    head.className = "site-header";
    head.innerHTML = `<div class="container bar">
      <a class="brand" href="index.html"><img class="brand-mark" src="assets/img/logo-180.png" alt="" width="46" height="46"><span class="brand-name">${esc(C.STORE_NAME || "Figure Store")}</span></a>
      <nav class="nav">
        <a href="index.html" class="${active === "catalog" ? "active" : ""}">Catalogue</a>
        <a href="gallery.html" class="${active === "gallery" ? "active" : ""}">Gallery</a>
        <a href="bidding.html" class="${active === "bidding" ? "active" : ""}">Bid<span class="nav-long"> &amp; Offers</span></a>
        <span id="authSlot"></span>
      </nav></div>`;
    document.body.prepend(head);
    if (DEMO) {
      const n = document.createElement("div");
      n.className = "container";
      n.innerHTML = `<div class="notice">Demo mode \u2014 showing sample figures. Add your Supabase URL and key in <code>config.js</code> to go live.</div>`;
      head.after(n);
    }
    const foot = document.createElement("footer");
    foot.className = "site-footer";
    foot.innerHTML = `<div class="container">
      <span>\u00A9 ${new Date().getFullYear()} ${esc(C.STORE_NAME || "")} \u00B7 ${esc(C.STORE_TAGLINE || "")} \u00B7 <a class="admin-link" href="admin.html" target="_blank" rel="nofollow noopener">Admin</a></span>
      <span><a href="policies.html#privacy">Privacy</a> \u00B7 <a href="policies.html#terms">Terms</a> \u00B7 <a href="policies.html#cookies">Cookies</a> \u00B7 <a href="policies.html#refunds">Refunds</a></span>
      <span>Powered by <a href="https://webstudios.alwaysbready.me/" target="_blank" rel="noopener">Bready Web Studios</a></span></div>`;
    document.body.appendChild(foot);
    if (active === "catalog" || active === "bidding" || active === "gallery") sailingShip();
    scrollFx();
    refreshAuthSlot();
    auth.onChange(refreshAuthSlot);
    // "Forgot password" email links land here with a recovery session: ask for the new password
    if (!DEMO) sb.auth.onAuthStateChange((event) => { if (event === "PASSWORD_RECOVERY") openNewPassword(); });
  }

  // A small ship that sails down the right side of the screen as the page scrolls:
  // top of the page = just under the header, bottom of the page = bottom of the screen.
  // A wake trails behind and ripples spread from the hull; both pick up while the page is moving.
  function sailingShip() {
    const ship = document.createElement("div");
    ship.className = "sailing-ship";
    ship.setAttribute("aria-hidden", "true");
    ship.innerHTML = `
      <div class="wake"></div>
      <div class="ripples"><b></b><b></b><b></b></div>
      <div class="hull"><img src="assets/img/ship.webp" alt=""></div>`;
    document.body.appendChild(ship);
    let lastY = scrollY, queued = false;
    const place = () => {
      queued = false;
      const header = document.querySelector(".site-header");
      const top = (header ? header.getBoundingClientRect().bottom : 0) + 16;
      const max = document.documentElement.scrollHeight - innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
      const travel = Math.max(0, innerHeight - top - ship.offsetHeight - 14);
      ship.style.transform = `translateY(${(top + p * travel).toFixed(1)}px)`;
      if (scrollY !== lastY) {
        ship.classList.toggle("up", scrollY < lastY);
        ship.classList.add("moving");
        clearTimeout(ship._t); ship._t = setTimeout(() => ship.classList.remove("moving"), 260);
      }
      lastY = scrollY;
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(place); } };
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    ship.querySelector("img").addEventListener("load", queue);
    place();
  }

  // Scroll feel: compact header, progress line, hero parallax, back-to-top, and springy reveals.
  function scrollFx() {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const header = $(".site-header"), heroBox = $(".hero"), heroIn = $(".hero .container");
    const bar = document.createElement("div"); bar.className = "scroll-progress"; bar.setAttribute("aria-hidden", "true");
    const up = document.createElement("button"); up.type = "button"; up.className = "to-top"; up.setAttribute("aria-label", "Back to top"); up.textContent = "\u2191";
    up.onclick = () => scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    document.body.append(bar, up);

    let queued = false;
    const frame = () => {
      queued = false;
      const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
      header?.classList.toggle("scrolled", y > 8);
      bar.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max).toFixed(4) : 0})`;
      up.classList.toggle("show", y > innerHeight * 0.9);
      if (heroIn && !reduce) {
        const h = heroBox.offsetHeight || 1, p = Math.min(1, y / h);
        if (p < 1) { heroIn.style.transform = `translate3d(0, ${(y * 0.3).toFixed(1)}px, 0)`; heroIn.style.opacity = (1 - p * 1.1).toFixed(3); }
        heroBox.style.setProperty("--sky-shift", `${(Math.min(y, h) * 0.18).toFixed(1)}px`);
      }
    };
    addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(frame); } }, { passive: true });
    addEventListener("resize", frame);
    frame();

    // Reveals are for the shop only; the admin stays calm and quick to work in.
    if (reduce || AREA === "admin" || !("IntersectionObserver" in window)) return;
    document.documentElement.classList.add("fx");
    const SEL = ".poster, .section-title, .section-sub, .toolbar, .chips, .result-meta, .empty, .notice, .panel, .carousel, .car-bar";
    const seen = new Set();   // anything already shown appears instantly when lists refresh (e.g. auction timers)
    const keyOf = (el) => (el.closest("[id]")?.id || "") + "|" + (el.dataset.id || el.textContent.trim().slice(0, 80));
    const io = new IntersectionObserver((entries) => {
      let n = 0;
      entries.filter((e) => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
        .forEach((e) => { e.target.style.setProperty("--d", `${Math.min(n++, 7) * 70}ms`); e.target.classList.add("in"); io.unobserve(e.target); });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
    const prep = (root) => {
      const els = [...(root.matches?.(SEL) ? [root] : []), ...(root.querySelectorAll ? root.querySelectorAll(SEL) : [])];
      els.forEach((el) => {
        if (el.classList.contains("rv") || el.closest(".modal, .hero, .site-header, #toast")) return;
        el.classList.add("rv");
        const k = keyOf(el);
        if (seen.has(k)) { el.classList.add("in"); return; }
        seen.add(k);
        io.observe(el);
      });
    };
    prep(document.body);
    new MutationObserver((muts) => muts.forEach((m) => m.addedNodes.forEach((n) => n.nodeType === 1 && prep(n))))
      .observe(document.body, { childList: true, subtree: true });
  }

  async function refreshAuthSlot() {
    const slot = $("#authSlot"); if (!slot) return;
    const u = await auth.user();
    if (AREA === "admin") {
      // The admin page has its own login form; the header only shows who is signed in as admin.
      slot.innerHTML = u ? `<button class="user-chip admin-chip" id="signOutBtn" title="Sign out of admin">\uD83D\uDD11 <span class="chip-name">${esc(u.email.split("@")[0])} \u00B7 </span>Sign out</button>` : "";
    } else if (u) {
      slot.innerHTML = `<button class="user-chip" id="signOutBtn" title="Sign out"><span class="nav-long">${esc(u.email.split("@")[0])} \u00B7 </span>Sign out</button>`;
    } else {
      slot.innerHTML = `<button id="signInBtn"><span class="nav-long">Member </span>Sign in</button>`;
      $("#signInBtn").onclick = () => openAuth();
    }
    const out = $("#signOutBtn");
    if (out) out.onclick = async () => { await auth.signOut(); toast("Signed out"); refreshAuthSlot(); document.dispatchEvent(new Event("auth-changed")); };
  }

  // ---------- Modal + auth dialog ----------
  function openModal(html, narrow = false) {
    closeModal();
    const m = document.createElement("div");
    m.className = "modal"; m.id = "modal";
    m.innerHTML = `<div class="modal-box ${narrow ? "narrow" : ""}" role="dialog" aria-modal="true"><button class="modal-close" aria-label="Close">\u00D7</button>${html}</div>`;
    m.addEventListener("click", (e) => { if (e.target === m || e.target.classList.contains("modal-close")) closeModal(); });
    document.body.appendChild(m);
    document.addEventListener("keydown", escClose);
    return m;
  }
  function escClose(e) { if (e.key === "Escape") closeModal(); }
  function closeModal() { $("#modal")?.remove(); document.removeEventListener("keydown", escClose); }

  function openAuth(mode = "in", onDone, opts = {}) {
    const m = openModal(`<div class="modal-pad">
      <h2>${esc(opts.title || "Member sign in")}</h2>
      <p style="margin:-4px 0 12px;color:var(--muted);font-weight:600">${esc(opts.note || "A free member account lets you bid on auctions and make offers.")}</p>
      <div class="tabs"><button class="btn sm" data-t="in">Sign in</button><button class="btn sm ghost" data-t="up">Join (free)</button></div>
      <form id="authForm">
        <div class="field up-only"><label for="tb-c1">Name</label><input id="tb-c1" name="name" autocomplete="name"></div>
        <div class="field up-only"><label for="tb-c2">Mobile (for winner contact)</label><input id="tb-c2" name="phone" type="tel" placeholder="05X XXX XXXX" autocomplete="tel"></div>
        <div class="field"><label for="tb-c3">Email</label><input id="tb-c3" name="email" type="email" required autocomplete="email"></div>
        <div class="field"><label for="tb-c4">Password</label><input id="tb-c4" name="password" type="password" minlength="6" required autocomplete="current-password"></div>
        <label class="up-only" style="display:flex;gap:10px;align-items:flex-start;margin:4px 0 12px;font-size:14px;font-weight:600"><input type="checkbox" name="consent" style="width:18px;height:18px;flex:none;margin-top:2px"> <span>I agree to the <a href="policies.html#privacy" target="_blank" rel="noopener">Privacy Policy</a> and <a href="policies.html#terms" target="_blank" rel="noopener">Terms</a>, and allow Toy Buddies to use my details to run my account and contact me if I win.</span></label>
        <button class="btn block" type="submit" id="authSubmit">Sign in</button>
        <p style="text-align:center;margin:10px 0 0"><a href="#" id="forgot">Forgot password?</a></p>
      </form></div>`, true);
    const setMode = (t) => {
      mode = t;
      $$("[data-t]", m).forEach((b) => b.classList.toggle("ghost", b.dataset.t !== t));
      $$(".up-only", m).forEach((el) => el.classList.toggle("hidden", t !== "up"));
      $("[name=name]", m).required = t === "up";
      $("[name=consent]", m).required = t === "up";
      $("#authSubmit", m).textContent = t === "up" ? "Join" : "Sign in";
    };
    $$("[data-t]", m).forEach((b) => (b.onclick = () => setMode(b.dataset.t)));
    setMode(mode);
    $("#forgot", m).onclick = async (e) => {
      e.preventDefault();
      const email = $("[name=email]", m).value.trim();
      if (!email) return toast("Type your email first", true);
      try { await auth.resetPassword(email); toast("Password reset link sent to your email"); } catch (x) { toast(x.message, true); }
    };
    $("#authForm", m).onsubmit = async (e) => {
      e.preventDefault();
      const f = new FormData(e.target), btn = $("#authSubmit", m);
      btn.disabled = true;
      try {
        if (mode === "up") {
          const r = await auth.signUp(f.get("email").trim(), f.get("password"), f.get("name").trim(), f.get("phone").trim());
          if (!DEMO && !r?.session) { closeModal(); toast("Check your email to confirm your account, then sign in."); return; }
          toast("Welcome aboard!");
        } else {
          await auth.signIn(f.get("email").trim(), f.get("password"));
          toast("Signed in");
        }
        closeModal(); refreshAuthSlot(); document.dispatchEvent(new Event("auth-changed")); onDone && onDone();
      } catch (x) { toast(x.message, true); } finally { btn.disabled = false; }
    };
  }

  function openNewPassword() {
    const m = openModal(`<div class="modal-pad">
      <h2>Choose a new password</h2>
      <form id="newPwForm">
        <div class="field"><label for="tb-c5">New password</label><input id="tb-c5" name="pw" type="password" minlength="8" required autocomplete="new-password"></div>
        <div class="field"><label for="tb-c6">Repeat new password</label><input id="tb-c6" name="pw2" type="password" minlength="8" required autocomplete="new-password"></div>
        <button class="btn block" type="submit">Save password</button>
      </form></div>`, true);
    $("#newPwForm", m).onsubmit = async (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      if (f.get("pw") !== f.get("pw2")) return toast("The passwords don't match", true);
      try { await auth.updatePassword(f.get("pw")); closeModal(); toast("Password updated"); refreshAuthSlot(); document.dispatchEvent(new Event("auth-changed")); }
      catch (x) { toast(x.message, true); }
    };
  }

  function waLink(text) {
    if (!C.WHATSAPP) return "";
    return `https://wa.me/${C.WHATSAPP}?text=${encodeURIComponent(text)}`;
  }

  window.App = { C, DEMO, AREA, sb, gallery, $, $$, esc, money, debounce, toast, placeholder, imgOf, auth, api, admin, renderChrome, refreshAuthSlot, openModal, closeModal, openAuth, waLink };
})();
