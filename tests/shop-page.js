// Page object: tests say what the user does, this file knows how to find things.
class ShopPage {
  constructor(page) {
    this.page = page;
    this.message = page.getByRole('alert');
    this.cartHeading = page.getByRole('heading', { name: 'Your cart' });
    this.count = page.getByTestId('count');
    this.total = page.getByTestId('total');
  }
  open() {
    return this.page.goto('/');
  }
  async login(user, pass) {
    await this.page.getByLabel('Username').fill(user);
    await this.page.getByLabel('Password').fill(pass);
    await this.page.getByRole('button', { name: 'Log in' }).click();
  }
  addItem() {
    return this.page.getByRole('button', { name: /Add notebook/ }).click();
  }
  async applyCoupon(code) {
    await this.page.getByLabel('Coupon').fill(code);
    await this.page.getByRole('button', { name: 'Apply coupon' }).click();
  }
}

module.exports = { ShopPage };
