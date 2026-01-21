if (typeof File === 'undefined') { global.File = class extends Object {}; }
const express = require('express');
const axios = require('axios');
const cheerio = require('cheerio');
const cors = require('cors');
const app = express();
app.use(cors());

// قائمة المواقع (المصادر) - أضفنا أكوام وعرب سيد وفصل إعلاني
const SOURCES = [
    { name: 'Akwam', url: 'https://ak.sv', item: '.entry-box', title: '.entry-title', img: 'img' },
    { name: 'Arabseed', url: 'https://arabsd.one', item: '.MovieBlock', title: 'h4', img: 'img' },
    { name: 'Wecima', url: 'https://mycima.pw', item: '.GridItem', title: '.GridItem--Title', img: 'img' },
    { name: 'FaselHD', url: 'https://www.faselhd.ac', item: '.postItem', title: '.postTitle', img: 'img' }
];

const headers = { 
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
    'Accept-Language': 'ar,en-US;q=0.9,en;q=0.8'
};

app.get('/api/movies', async (req, res) => {
    let allMovies = [];

    // محاولة الجلب من كل المصادر بالترتيب
    for (let source of SOURCES) {
        try {
            console.log(`📡 جاري الاختراق والجلب من: ${source.name}...`);
            const response = await axios.get(source.url, { headers, timeout: 8000 });
            const $ = cheerio.load(response.data);
            
            $(source.item).each((i, el) => {
                const title = $(el).find(source.title).text().trim();
                let poster = $(el).find(source.img).attr('data-src') || $(el).find(source.img).attr('src') || $(el).find(source.img).attr('data-lazy-src');
                const link = $(el).find('a').attr('href');

                if (title && link && allMovies.length < 60) {
                    allMovies.push({
                        title: `[${source.name}] ${title}`,
                        poster: poster,
                        id: Buffer.from(link).toString('base64')
                    });
                }
            });
            console.log(`✅ مصدر ${source.name} أعطانا ${allMovies.length} فيلم.`);
        } catch (e) {
            console.log(`⚠️ مصدر ${source.name} متعثر حالياً، ننتقل للتالي...`);
        }
    }

    if (allMovies.length === 0) {
        console.log("❌ جميع المصادر مغلقة! جرب استخدام VPN على الاستضافة أو تغيير الروابط.");
    }
    res.json(allMovies);
});

app.get('/api/watch/:id', async (req, res) => {
    try {
        const link = Buffer.from(req.params.id, 'base64').toString('ascii');
        const response = await axios.get(link, { headers });
        const $ = cheerio.load(response.data);
        // محاولة إيجاد أي رابط مشغل (iframe أو video)
        const watchLink = $('iframe').attr('src') || $('.WatchServersList li:first-child').attr('data-url'); 
        res.json({ streamUrl: watchLink });
    } catch (e) { res.json({ streamUrl: '' }); }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 السيرفر المتعدد يعمل على المنفذ ${PORT}`));