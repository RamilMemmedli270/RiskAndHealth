const SUPABASE_URL = "https://zbcdjytapbcrtxopaemq.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_qOLmCcDMyH4eQWGhXawZOg_6ET9LF8v";

const CATEGORY_DEFAULT_IMAGES = {
  "Əməyin Mühafizəsi və SƏTƏM": "assets/images/banner-setem.jpg",
  "Hüquqi Xidmətlər": "assets/images/banner-legal.jpg",
  "İnsan Resursları və Kadr": "assets/images/banner-hr.jpg",
  "Mühasibat və Vergi": "assets/images/banner-finance.jpg"
};

function getSupabaseClient() {
  if (typeof window.supabase === "undefined" || !window.supabase.createClient) {
    return null;
  }
  if (!window._rhSupabase) {
    window._rhSupabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return window._rhSupabase;
}

function getArticleImage(category, imageUrl) {
  if (imageUrl && String(imageUrl).trim()) {
    return String(imageUrl).trim();
  }
  return CATEGORY_DEFAULT_IMAGES[category] || "assets/images/banner-setem.jpg";
}

function normalizeArticleRow(row) {
  const intro = Array.isArray(row.intro)
    ? row.intro
    : String(row.body || row.intro || "")
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean);

  const items = Array.isArray(row.items)
    ? row.items
    : String(row.items_text || "")
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);

  const outro = Array.isArray(row.outro)
    ? row.outro
    : String(row.outro || "")
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean);

  const wordCount = (intro.join(" ") + " " + items.join(" ") + " " + outro.join(" ")).split(/\s+/).filter(Boolean).length;
  const readMins = Math.max(1, Math.ceil(wordCount / 160));

  return {
    id: row.id,
    category: row.category || "Əməyin Mühafizəsi və SƏTƏM",
    title: row.title || "",
    summary: row.summary || "",
    image: getArticleImage(row.category, row.image_url || row.image),
    readTime: row.readTime || `${readMins} dəq oxu`,
    legalBasis: row.legal_basis || row.legalBasis || "",
    intro,
    listTitle: row.list_title || row.listTitle || "Əsas məqamlar:",
    items,
    highlightTitle: row.highlight_title || row.highlightTitle || "",
    outro,
    createdAt: row.created_at || null
  };
}

async function fetchAllArticles() {
  const client = getSupabaseClient();
  if (client) {
    try {
      const { data, error } = await client
        .from("articles")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && Array.isArray(data) && data.length > 0) {
        return data.map(normalizeArticleRow);
      }
    } catch (e) {
      console.warn("Supabase articles fallback:", e);
    }
  }
  return (typeof ARTICLES_DATA !== "undefined" ? ARTICLES_DATA : []).map(normalizeArticleRow);
}

async function fetchArticleById(id) {
  const client = getSupabaseClient();
  if (client && id) {
    try {
      const { data, error } = await client
        .from("articles")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (!error && data) {
        return normalizeArticleRow(data);
      }
    } catch (e) {
      console.warn("Supabase single article fallback:", e);
    }
  }
  const list = typeof ARTICLES_DATA !== "undefined" ? ARTICLES_DATA : [];
  const found = list.find((a) => String(a.id) === String(id)) || list[0];
  return found ? normalizeArticleRow(found) : null;
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
