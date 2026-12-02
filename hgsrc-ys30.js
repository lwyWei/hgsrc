// 黄果短剧 TVBox / 影视仓 JS 源（影视3.0 兼容版，由 hgsrc.json 改写）
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6 Mobile/15E148 Safari/604.1';

const MIRRORS = [
  'https://sysu.qdzsjtzsb.cc',
  'https://ruc.qdzsjtzsb.cc',
  'https://hust.qdzsjtzsb.cc',
  'https://26373.qdzsjtzsb.cc',
  'https://sjtu.qdzsjtzsb.cc',
  'https://hit.qdzsjtzsb.cc',
  'https://xmu.qdzsjtzsb.cc',
  'https://scu.qdzsjtzsb.cc',
  'https://pku.qdzsjtzsb.cc',
  'https://nku.qdzsjtzsb.cc',
  'https://bnu.qdzsjtzsb.cc',
  'https://fdu.qdzsjtzsb.cc',
  'https://zju.qdzsjtzsb.cc',
  'https://sdu.qdzsjtzsb.cc',
  'https://nju.qdzsjtzsb.cc',
  'https://whu.qdzsjtzsb.cc'
];

let activeBase = MIRRORS[0];

// 兼容不同影视分支的 req 返回格式：字符串 / {content} / {body} / {data}
function extractText(res) {
  if (typeof res === 'string') return res;
  if (!res) return '';
  if (typeof res.content === 'string') return res.content;
  if (typeof res.body === 'string') return res.body;
  if (typeof res.data === 'string') return res.data;
  if (res.content) return String(res.content);
  if (res.body) return String(res.body);
  return '';
}

function httpGet(url) {
  try {
    if (typeof req === 'function') {
      const res = req(url, {
        method: 'GET',
        headers: {
          'User-Agent': UA,
          'Accept': 'application/json',
          'Referer': activeBase + '/'
        },
        timeout: 8000
      });
      return extractText(res);
    }
  } catch (e) {}
  return '';
}

// 不同分支的 req 对 POST 正文参数名不一样：有的认 body，有的认 data。
// 先用 body 试一次，拿不到结果再用 data 试一次。
function httpPost(url, bodyObj) {
  const bodyStr = JSON.stringify(bodyObj || {});
  const headers = {
    'User-Agent': UA,
    'Accept': 'application/json',
    'Content-Type': 'application/json',
    'Referer': activeBase + '/',
 
    'Origin': activeBase
  };
  try {
    if (typeof req === 'function') {
      const res = req(url, {
        method: 'POST',
        headers: headers,
        body: bodyStr,
        timeout: 10000
      });
      const txt = extractText(res);
      if (txt) return txt;
    }
  } catch (e) {}
  try {
    if (typeof req === 'function') {
      const res = req(url, {
        method: 'POST',
        headers: headers,
        data: bodyStr,
        timeout: 10000
      });
      return extractText(res);
    }
  } catch (e) {}
  return '';
}

function pickMirror() {
  for (let i = 0; i < MIRRORS.length; i++) {
    const m = MIRRORS[i];
    const txt = httpGet(m + '/api/videos?page=1&size=1');
    if (txt) {
      try {
        const j = JSON.parse(txt);
        if (j && j.status === 1 && j.data && j.data.items) {
          activeBase = m;
          return m;
        }
      } catch (e) {}
    }
  }
  return activeBase;
}

function mapVodList(items) {
  return (items || []).map(function (v) {
    return {
      vod_id: String(v.id || ''),
      vod_name: v.title || '',
      vod_pic: v.cover || '',
      vod_remarks: v.episode_count ? ('共' + v.episode_count + '集') : (v.score ? String(v.score) : '')
    };
  });
}

async function init(cfg) {
  pickMirror();
  return {};
}

async function home(filter) {
  const classes = [
    { type_id: 'all', type_name: '全部短剧' },
    { type_id: 'hot', type_name: '热门榜' },
    { type_id: 'original', type_name: '原创短剧' }
  ];
  return JSON.stringify({
    class: classes,
    filters: {}
  });
}

async function homeVod() {
  const b = pickMirror();
  const txt = httpGet(b + '/api/videos?page=1&size=20');
  let list = [];
  try {
    const j = JSON.parse(txt);
    if (j && j.data && j.data.items) {
      list = mapVodList(j.data.items);
    }
  } catch (e) {}
  return JSON.stringify({ list: list });
}

async function category(tid, pg, filter, extend) {
  const page = parseInt(pg, 10) || 1;
  const b = pickMirror();
  let apiUrl = b + '/api/videos?page=' + page + '&size=20';
  if (tid === 'hot') {
    apiUrl = b + '/api/ranks/hot';
  } else if (tid === 'original') {
    apiUrl = b + '/api/videos?is_original=1&page=' + page + '&size=20';
  }
  const txt = httpGet(apiUrl);
  let list = [];
  try {
    const j = JSON.parse(txt);
    const items = (j && j.data && j.data.items) || [];
    list = items.map(function (v) {
      const id = v.video_id || v.id;
      return {
        vod_id: String(id || ''),
        vod_name: v.title || '',
        vod_pic: v.cover || '',
        vod_remarks: v.cate_name || (v.episode_count ? ('共' + v.episode_count + '集') : '')
      };
    });
  } catch (e) {}
  return JSON.stringify({
    page: page,
    pagecount: 99,
    limit: 20,
    total: 999,
    list: list
  });
}

async function detail(id) {
  const b = pickMirror();
  const txt = httpGet(b + '/api/videos/' + encodeURIComponent(id));
  let vod = {
    vod_id: String(id),
    vod_name: '',
    vod_pic: '',
    vod_content: '',
    vod_play_from: '黄果线路',
    vod_play_url: ''
  };
  try {
    const j = JSON.parse(txt);
    const d = (j && j.data) || {};
    vod.vod_name = d.title || '';
    vod.vod_pic = d.cover || '';
    vod.vod_content = d.description || '';
    const eps = d.episodes || [];
    if (eps.length > 0) {
      const playList = eps.map(function (e, idx) {
        const epNum = e.ep_num || (idx + 1);
        const epTitle = e.title || ('第' + epNum + '集');
        return epTitle + '$' + id + '@@' + epNum;
      });
      vod.vod_play_url = playList.join('#');
    } else if (d.video_url) {
      vod.vod_play_url = '正片$' + d.video_url;
    }
  } catch (e) {}
  return JSON.stringify({ list: [vod] });
}

async function play(flag, id, flags) {
  if (/^https?:\/\//i.test(id)) {
    return JSON.stringify({ parse: 0, url: id, header: { 'User-Agent': UA } });
  }
  const parts = String(id).split('@@');
  const vid = parts[0];
  const ep = parts[1] || '1';
  const b = pickMirror();
  const txt = httpPost(b + '/api/videos/' + encodeURIComponent(vid) + '/episodes/' + encodeURIComponent(ep) + '/playback', {});
  let playUrl = '';
  try {
    const j = JSON.parse(txt);
    const d = (j && j.data) || {};
    const streams = d.streams || {};
    playUrl = streams.main || streams.hevc || d.video_url || d.video_url_hevc || streams.preview || '';
  } catch (e) {}
  return JSON.stringify({
    parse: 0,
    url: playUrl,
    header: {
      'User-Agent': UA,
      'Referer': b + '/'
    }
  });
}

async function search(wd, quick, pg) {
  const page = parseInt(pg, 10) || 1;
  const b = pickMirror();
  const txt = httpGet(b + '/api/search?q=' + encodeURIComponent(wd || '') + '&page=' + page + '&size=20');
  let list = [];
  try {
    const j = JSON.parse(txt);
    if (j && j.data && j.data.items) {
      list = mapVodList(j.data.items);
    }
  } catch (e) {}
  return JSON.stringify({
    page: page,
    pagecount: 10,
    limit: 20,
    total: list.length,
    list: list
  });
}

export default {
  init,
  home,
  homeVod,
  category,
  detail,
  play,
  search
};
