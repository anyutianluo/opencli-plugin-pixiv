import { cli } from "@jackwener/opencli/registry";

// ========== 1. search - 搜索作品 ==========
cli({
  site: "pixiv",
  name: "search",
  access: "read",
  description: "搜索 Pixiv 作品",
  strategy: "public",
  browser: true,
  args: [
    {
      name: "query",
      type: "str",
      positional: true,
      required: true,
      help: "搜索关键词"
    },
    {
      name: "limit",
      type: "int",
      default: 20,
      help: "返回数量"
    }
  ],
  columns: ["rank", "id", "title", "userName", "tags", "url"],
  func: async (page, kwargs) => {
    const { query, limit } = kwargs;
    await page.goto("https://www.pixiv.net", { waitUntil: "networkidle0" });

    const data = await page.evaluate(async (keyword, limit) => {
      try {
        const params = new URLSearchParams({
          word: keyword,
          type: "all",
          order: "date_d",
          mode: "safe"
        });
        const url = `https://www.pixiv.net/ajax/search/artworks/${encodeURIComponent(keyword)}?${params.toString()}`;
        const resp = await fetch(url, {
          headers: {
            "Referer": "https://www.pixiv.net/"
          }
        });
        if (!resp.ok) {
          console.error("HTTP error:", resp.status);
          return [];
        }
        const json = await resp.json();
        if (json.error) {
          console.error("API error:", json.message);
          return [];
        }
        const items = json.body?.illustManga?.data || [];

        return items.slice(0, limit).map((item, i) => ({
          rank: i + 1,
          id: item.id || "",
          title: item.title || "",
          userName: item.userName || "",
          tags: (item.tags || []).join(", "),
          url: `https://www.pixiv.net/artworks/${item.id}`
        }));
      } catch (err) {
        console.error("Fetch error:", err.message);
        return [];
      }
    }, query, limit);

    return data;
  }
});

// ========== 2. detail - 作品详情 ==========
cli({
  site: "pixiv",
  name: "detail",
  access: "read",
  description: "获取 Pixiv 作品详情",
  strategy: "public",
  browser: true,
  args: [
    {
      name: "illust_id",
      type: "str",
      positional: true,
      required: true,
      help: "作品 ID"
    }
  ],
  columns: ["id", "title", "userName", "tags", "likeCount", "viewCount", "url"],
  func: async (page, kwargs) => {
    const { illust_id } = kwargs;
    await page.goto(`https://www.pixiv.net/artworks/${illust_id}`, { waitUntil: "networkidle0" });

    const data = await page.evaluate(async (id) => {
      try {
        const resp = await fetch(`https://www.pixiv.net/ajax/illust/${id}`, {
          headers: {
            "Referer": `https://www.pixiv.net/artworks/${id}`
          }
        });
        if (!resp.ok) {
          console.error("HTTP error:", resp.status);
          return [];
        }
        const json = await resp.json();
        if (json.error) {
          console.error("API error:", json.message);
          return [];
        }
        const item = json.body || {};

        return [{
          id: item.illustId || item.id || id,
          title: item.illustTitle || item.title || "",
          userName: item.userName || item.userId || "",
          tags: (item.tags?.tags || []).map(t => t.tag).join(", "),
          likeCount: item.likeCount || 0,
          viewCount: item.viewCount || 0,
          url: `https://www.pixiv.net/artworks/${id}`
        }];
      } catch (err) {
        console.error("Fetch error:", err.message);
        return [];
      }
    }, illust_id);

    return data;
  }
});

// ========== 3. download - 下载作品图片 ==========
cli({
  site: "pixiv",
  name: "download",
  access: "read",
  description: "下载 Pixiv 作品图片 (输出图片 URL)",
  strategy: "public",
  browser: true,
  args: [
    {
      name: "illust_id",
      type: "str",
      positional: true,
      required: true,
      help: "作品 ID"
    }
  ],
  columns: ["page", "image_url", "width", "height"],
  func: async (page, kwargs) => {
    const { illust_id } = kwargs;
    await page.goto(`https://www.pixiv.net/artworks/${illust_id}`, { waitUntil: "networkidle0" });

    const data = await page.evaluate(async (id) => {
      try {
        const resp = await fetch(`https://www.pixiv.net/ajax/illust/${id}/pages`, {
          headers: {
            "Referer": `https://www.pixiv.net/artworks/${id}`
          }
        });
        if (!resp.ok) {
          console.error("HTTP error:", resp.status);
          return [];
        }
        const json = await resp.json();
        if (json.error) {
          console.error("API error:", json.message);
          return [];
        }
        const pages = json.body || [];

        return pages.map((p, i) => ({
          page: i + 1,
          image_url: p.urls?.original || p.urls?.regular || "",
          width: p.width || "",
          height: p.height || ""
        }));
      } catch (err) {
        console.error("Fetch error:", err.message);
        return [];
      }
    }, illust_id);

    return data;
  }
});

// ========== 4. illusts - 用户作品列表 ==========
cli({
  site: "pixiv",
  name: "illusts",
  access: "read",
  description: "获取 Pixiv 用户的所有作品",
  strategy: "public",
  browser: true,
  args: [
    {
      name: "user_id",
      type: "str",
      positional: true,
      required: true,
      help: "用户 ID"
    },
    {
      name: "limit",
      type: "int",
      default: 20,
      help: "返回数量"
    }
  ],
  columns: ["rank", "id", "title", "url"],
  func: async (page, kwargs) => {
    const { user_id, limit } = kwargs;
    await page.goto(`https://www.pixiv.net/users/${user_id}`, { waitUntil: "networkidle0" });

    const data = await page.evaluate(async (uid, limit) => {
      try {
        const resp = await fetch(`https://www.pixiv.net/ajax/user/${uid}/profile/all`, {
          headers: {
            "Referer": `https://www.pixiv.net/users/${uid}`
          }
        });
        if (!resp.ok) {
          console.error("HTTP error:", resp.status);
          return [];
        }
        const json = await resp.json();
        if (json.error) {
          console.error("API error:", json.message);
          return [];
        }
        const illusts = json.body?.illusts || {};

        return Object.values(illusts)
          .sort((a, b) => (b.updateDate || 0) - (a.updateDate || 0))
          .slice(0, limit)
          .map((item, i) => ({
            rank: i + 1,
            id: item.id || item.illustId || "",
            title: item.title || "",
            url: `https://www.pixiv.net/artworks/${item.id || item.illustId}`
          }));
      } catch (err) {
        console.error("Fetch error:", err.message);
        return [];
      }
    }, user_id, limit);

    return data;
  }
});

// ========== 5. ranking - 排行榜 ==========
cli({
  site: "pixiv",
  name: "ranking",
  access: "read",
  description: "获取 Pixiv 排行榜",
  strategy: "public",
  browser: true,
  args: [
    {
      name: "mode",
      type: "str",
      default: "daily",
      help: "排行模式: daily, weekly, monthly, male, female, rookie, original"
    },
    {
      name: "content",
      type: "str",
      default: "illust",
      help: "内容类型: illust, manga, ugoira"
    },
    {
      name: "limit",
      type: "int",
      default: 20,
      help: "返回数量"
    }
  ],
  columns: ["rank", "id", "title", "userName", "url"],
  func: async (page, kwargs) => {
    const { mode, content, limit } = kwargs;
    await page.goto("https://www.pixiv.net", { waitUntil: "networkidle0" });

    const data = await page.evaluate(async (mode, content, limit) => {
      try {
        const params = new URLSearchParams({
          format: "json",
          mode: mode,
          content: content
        });
        const url = `https://www.pixiv.net/ranking.php?${params.toString()}`;
        const resp = await fetch(url, {
          headers: {
            "Referer": "https://www.pixiv.net/"
          }
        });
        if (!resp.ok) {
          console.error("HTTP error:", resp.status);
          return [];
        }
        const json = await resp.json();
        const contents = json.contents || [];

        return contents.slice(0, limit).map((item, i) => ({
          rank: i + 1,
          id: item.illust_id || item.id || "",
          title: item.title || "",
          userName: item.user_name || "",
          url: `https://www.pixiv.net/artworks/${item.illust_id}`
        }));
      } catch (err) {
        console.error("Fetch error:", err.message);
        return [];
      }
    }, mode, content, limit);

    return data;
  }
});

// ========== 6. user - 用户信息 ==========
cli({
  site: "pixiv",
  name: "user",
  access: "read",
  description: "获取 Pixiv 用户信息",
  strategy: "public",
  browser: true,
  args: [
    {
      name: "uid",
      type: "str",
      positional: true,
      required: true,
      help: "用户 ID"
    }
  ],
  columns: ["id", "name", "account", "following", "followed", "url"],
  func: async (page, kwargs) => {
    const { uid } = kwargs;
    await page.goto(`https://www.pixiv.net/users/${uid}`, { waitUntil: "networkidle0" });

    const data = await page.evaluate(async (uid) => {
      try {
        const resp = await fetch(`https://www.pixiv.net/ajax/user/${uid}?full=1`, {
          headers: {
            "Referer": `https://www.pixiv.net/users/${uid}`
          }
        });
        if (!resp.ok) {
          console.error("HTTP error:", resp.status);
          return [];
        }
        const json = await resp.json();
        if (json.error) {
          console.error("API error:", json.message);
          return [];
        }
        const item = json.body || {};

        return [{
          id: item.userId || uid,
          name: item.name || "",
          account: item.account || "",
          following: item.following || 0,
          followed: item.followed || 0,
          url: `https://www.pixiv.net/users/${uid}`
        }];
      } catch (err) {
        console.error("Fetch error:", err.message);
        return [];
      }
    }, uid);

    return data;
  }
});
