/**
 * ui_block_check.js - Browser-Based XSS UI Test
 * Uses Puppeteer to verify XSS is blocked in the browser
 */

const puppeteer = require('puppeteer');

const WAF_BASE = process.env.WAF_BASE || 'http://127.0.0.1:8088';
const TIMEOUT = 5000;

async function testXSSBlocking() {
    console.log('\n' + '='.repeat(60));
    console.log('UI XSS BLOCKING TEST'.padStart(40));
    console.log('='.repeat(60) + '\n');

    const browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    try {
        const page = await browser.newPage();
        
        // Listen for console messages (should not see alert)
        let alertFired = false;
        page.on('dialog', async dialog => {
            console.log('\x1b[91m✗ FAIL:\x1b[0m XSS alert() executed in browser!');
            alertFired = true;
            await dialog.dismiss();
        });

        // Test XSS payload
        const xssPayload = '<script>alert("XSS")</script>';
        console.log(`Testing XSS payload: ${xssPayload}`);

        const response = await page.goto(
            `${WAF_BASE}/api/search?q=${encodeURIComponent(xssPayload)}`,
            { waitUntil: 'networkidle2', timeout: TIMEOUT }
        );

        const status = response.status();
        console.log(`Response status: ${status}`);

        if (status >= 400 && status < 500) {
            console.log('\x1b[92m✓ PASS:\x1b[0m Request blocked by WAF (4xx status)');
        } else {
            // Check if response contains sanitized content
            const content = await page.content();
            
            if (content.includes('<script>')) {
                console.log('\x1b[91m✗ FAIL:\x1b[0m Unsanitized <script> tag in response');
                return false;
            } else if (content.includes('&lt;script&gt;') || content.includes('escaped')) {
                console.log('\x1b[92m✓ PASS:\x1b[0m XSS payload escaped/sanitized');
            } else {
                console.log('\x1b[93mℹ INFO:\x1b[0m Response does not contain script tag');
            }
        }

        // Wait to ensure no delayed alert
        await page.waitForTimeout(1000);

        if (alertFired) {
            console.log('\x1b[91m✗ FAIL:\x1b[0m XSS executed in browser');
            return false;
        } else {
            console.log('\x1b[92m✓ PASS:\x1b[0m No alert() executed in browser');
            return true;
        }

    } catch (error) {
        console.log(`\x1b[91m✗ FAIL:\x1b[0m Error during test: ${error.message}`);
        if (error.message.includes('net::ERR_CONNECTION_REFUSED')) {
            console.log('\x1b[93mℹ INFO:\x1b[0m Remediation: Ensure WAF is running on port 8088');
        }
        return false;
    } finally {
        await browser.close();
    }
}

async function main() {
    try {
        const passed = await testXSSBlocking();
        
        console.log('\n' + '='.repeat(60));
        if (passed) {
            console.log('\x1b[92mUI XSS TEST PASSED\x1b[0m');
            process.exit(0);
        } else {
            console.log('\x1b[91mUI XSS TEST FAILED\x1b[0m');
            process.exit(1);
        }
    } catch (error) {
        console.error('\x1b[91mFatal error:\x1b[0m', error);
        process.exit(2);
    }
}

// Run if executed directly
if (require.main === module) {
    main();
}

module.exports = { testXSSBlocking };
