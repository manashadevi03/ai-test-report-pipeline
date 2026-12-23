const { test, expect } = require('@playwright/test');
const { ShopPage } = require('./shop-page');

test.describe('Cart', () => {
  let shop;
  test.beforeEach(async ({ page }) => {
    shop = new ShopPage(page);
    await shop.open();
    await shop.login('demo', 'demo123');
  });

  test('adding two items updates count and total', async () => {
    await shop.addItem();
    await shop.addItem();
    await expect(shop.count).toHaveText('2');
    await expect(shop.total).toHaveText('1000');
  });

  test('SAVE10 takes 10 percent off', async () => {
    await shop.addItem();
    await shop.addItem();
    await shop.applyCoupon('SAVE10');
    await expect(shop.total).toHaveText('900');
  });

  test('unknown coupon changes nothing', async () => {
    await shop.addItem();
    await shop.applyCoupon('FREE');
    await expect(shop.total).toHaveText('500');
  });
});
