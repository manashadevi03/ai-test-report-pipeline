const { test, expect } = require('@playwright/test');
const { ShopPage } = require('./shop-page');

test.describe('Login', () => {
  let shop;
  test.beforeEach(async ({ page }) => {
    shop = new ShopPage(page);
    await shop.open();
  });

  test('valid user can log in', async () => {
    await shop.login('demo', 'demo123');
    await expect(shop.cartHeading).toBeVisible();
  });

  test('wrong password shows an error', async () => {
    await shop.login('demo', 'wrong');
    await expect(shop.message).toHaveText('Wrong username or password');
  });

  test('empty form asks for details', async () => {
    await shop.login('', '');
    await expect(shop.message).toHaveText('Enter a username and password');
  });

  test('account locks after 3 wrong passwords', async () => {
    for (let i = 0; i < 3; i++) await shop.login('demo', 'wrong');
    await expect(shop.message).toHaveText('Account locked');
  });
});
