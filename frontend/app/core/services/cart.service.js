angular.module('autoparts')
  .service('CartService', ['ApiService', 'AuthService', function(ApiService, AuthService) {
    var self = this;
    self.cart = null;
    self.itemCount = 0;

    self.loadCart = function() {
      if (!AuthService.isLoggedIn()) return;
      return ApiService.get('/cart').then(function(resp) {
        self.cart = resp.data;
        self.itemCount = resp.data.items ? resp.data.items.length : 0;
        return resp.data;
      });
    };

    self.addItem = function(productId, quantity) {
      return ApiService.post('/cart/items', { product_id: productId, quantity: parseInt(quantity, 10) || 1 })
        .then(function(resp) {
          self.cart = resp.data;
          self.itemCount = resp.data.items ? resp.data.items.length : 0;
          return resp.data;
        });
    };

    self.updateItem = function(itemId, quantity) {
      return ApiService.put('/cart/items/' + itemId, { quantity: quantity })
        .then(function(resp) {
          self.cart = resp.data;
          self.itemCount = resp.data.items ? resp.data.items.length : 0;
          return resp.data;
        });
    };

    self.removeItem = function(itemId) {
      return ApiService.delete('/cart/items/' + itemId)
        .then(function(resp) {
          self.cart = resp.data;
          self.itemCount = resp.data.items ? resp.data.items.length : 0;
          return resp.data;
        });
    };
  }]);
