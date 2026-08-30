const chromium = require('@sparticuz/chromium');
const puppeteer = require('puppeteer-core');

module.exports = async (req, res) => {
    // CORS Header (যে কোনো ওয়েবসাইট থেকে রিকোয়েস্ট আসার অনুমতি দেওয়া)
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET');

    const email = req.query.email;

    if (!email || !email.includes('@gmail.com')) {
        return res.status(400).json({ exists: false, message: "Invalid email" });
    }

    let browser = null;
    try {
        // Vercel Serverless Chromium সেটআপ
        browser = await puppeteer.launch({
            args: chromium.args,
            defaultViewport: chromium.defaultViewport,
            executablePath: await chromium.executablePath(),
            headless: chromium.headless,
            ignoreHTTPSErrors: true,
        });

        const page = await browser.newPage();
        
        // গুগল সাইন-ইন পেজে যাওয়া
        await page.goto('https://accounts.google.com/ServiceLogin', { 
            waitUntil: 'networkidle2', 
            timeout: 15000 
        });

        await page.waitForSelector('input[type="email"]');
        await page.type('input[type="email"]', email);
        await page.click('#identifierNext');

        // ২.৫ সেকেন্ড অপেক্ষা করা
        await new Promise(r => setTimeout(r, 2500));

        const passwordInput = await page.$('input[type="password"]');
        const pageContent = await page.content();

        await browser.close();

        if (passwordInput) {
            return res.status(200).json({ exists: true, message: "Account exists" });
        }

        if (
            pageContent.includes("Couldn’t find your Google Account") || 
            pageContent.includes("Couldn't find") ||
            pageContent.includes("খুঁজে পাওয়া যায়নি")
        ) {
            return res.status(200).json({ exists: false, message: "Account does NOT exist" });
        }

        return res.status(200).json({ exists: false, message: "Account not found" });

    } catch (error) {
        if (browser) await browser.close();
        return res.status(500).json({ exists: false, error: error.message });
    }
};
