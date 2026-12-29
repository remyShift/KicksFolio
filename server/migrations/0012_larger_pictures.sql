-- StockX makes its pictures at the size asked: the thumbnails kept so far become as large as the others.
UPDATE "products"
SET "image_url" = replace("image_url", '&w=140&h=100&', '&w=700&h=500&')
WHERE "image_url" LIKE 'https://images.stockx.com/%&w=140&h=100&%';
