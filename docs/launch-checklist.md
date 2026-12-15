# CareerOS launch checklist

## Before connecting search tools

- Deploy the reviewed branch to `https://careeros-cv.vercel.app/`.
- Check `/robots.txt` and `/sitemap.xml` return successfully and use the CareerOS host.
- Open `/`, `/ar`, `/privacy`, `/ar/privacy`, and one English and Arabic guide. Confirm the canonical URL and language alternates in each page's source.
- Request a nonexistent path such as `/this-page-should-not-exist`. It should return an actual 404.
- Keep Gemini review disabled until the API key is attached to a project with active billing and the owner has reviewed Google's current terms. No app-side daily or request-count cap is configured.

## Google Search Console

1. Sign in to Search Console and add the URL-prefix property `https://careeros-cv.vercel.app/`.
2. Choose HTML meta-tag verification. Put Google's verification token in Vercel's `GOOGLE_SITE_VERIFICATION` environment variable and redeploy. A Domain property requires DNS control; use one only if you connect a custom domain whose DNS you manage.
3. After verification, open **Sitemaps** and submit `https://careeros-cv.vercel.app/sitemap.xml`.
4. Use URL Inspection on the home page and one guide. Sitemap submission is a discovery hint, not a promise of indexing.

## Bing Webmaster Tools

1. Sign in to Bing Webmaster Tools.
2. Import the verified Search Console property if available. Otherwise add and verify the site manually; put Bing's meta-tag token in Vercel's `BING_SITE_VERIFICATION` environment variable and redeploy if that method is offered.
3. Confirm the sitemap `https://careeros-cv.vercel.app/sitemap.xml` appears; submit it if import did not bring it across.
4. Check crawl/index reports after Bing processes the property.

## PageSpeed Insights

After the updated deployment is public, run the home page and one guide at [PageSpeed Insights](https://pagespeed.web.dev/) on mobile and desktop. Save the report URLs and record Performance, Accessibility, Best Practices, SEO, and Core Web Vitals. Repeat after any substantial layout or script change; lab results can vary between runs, while field data may not be available until enough real-user data exists.

## References

- [Google Search Console: verify site ownership](https://support.google.com/webmasters/answer/9008080)
- [Google Search Console: add a property](https://support.google.com/webmasters/answer/34592)
- [Bing Webmaster Tools: add and verify a site](https://www.bing.com/webmasters/help/add-and-verify-site-12184f8b)
- [Google: sitemap submission](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
