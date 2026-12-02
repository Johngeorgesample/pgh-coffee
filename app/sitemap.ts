import type { MetadataRoute } from 'next'
import { SITE_URL, buildShopUrl, getAllShopsForSeo, getNeighborhoodAreas, getSlugsForSeo } from '@/app/utils/seo'
import { areaPath } from '@/app/utils/neighborhoodAreas'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [shops, areas, roasterSlugs, companySlugs] = await Promise.all([
    getAllShopsForSeo(),
    getNeighborhoodAreas(),
    getSlugsForSeo('roaster'),
    getSlugsForSeo('companies'),
  ])

  const staticPages: MetadataRoute.Sitemap = [
    { url: SITE_URL },
    { url: `${SITE_URL}/about` },
    { url: `${SITE_URL}/submit-a-shop` },
    { url: `${SITE_URL}/stickers` },
    { url: `${SITE_URL}/neighborhoods` },
    { url: `${SITE_URL}/advent` },
  ]

  const areaPages: MetadataRoute.Sitemap = areas.map(({ area }) => ({
    url: `${SITE_URL}${areaPath(area)}`,
  }))

  const shopPages: MetadataRoute.Sitemap = shops.map(shop => ({
    url: buildShopUrl(shop),
  }))

  const roasterPages: MetadataRoute.Sitemap = roasterSlugs.map(slug => ({ url: `${SITE_URL}/roasters/${slug}` }))
  const companyPages: MetadataRoute.Sitemap = companySlugs.map(slug => ({ url: `${SITE_URL}/companies/${slug}` }))

  return [...staticPages, ...areaPages, ...shopPages, ...roasterPages, ...companyPages]
}
