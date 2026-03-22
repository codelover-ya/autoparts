angular.module('autoparts')
  .controller('CartController', ['$scope', '$state', 'CartService',
    function($scope, $state, CartService) {
      $scope.cart = null;
      $scope.loading = true;
      $scope.error = null;

      CartService.loadCart().then(function(cart) {
        $scope.cart = cart;
        $scope.loading = false;
      }).catch(function() { $scope.loading = false; });

      $scope.updateQuantity = function(item, qty) {
        if (qty < 1) return;
        CartService.updateItem(item.id, qty).then(function(cart) {
          $scope.cart = cart;
        }).catch(function(err) {
          $scope.error = (err.data && err.data.detail) || 'Не удалось обновить.';
        });
      };

      $scope.removeItem = function(item) {
        CartService.removeItem(item.id).then(function(cart) {
          $scope.cart = cart;
        });
      };

      $scope.getImage = function(product) {
        if (product && product.images && product.images.length > 0) {
          var p = product.images.find(function(i){ return i.is_primary; });
          return (p || product.images[0]).url;
        }
        return 'https://placehold.co/80x80/e8e8e8/666?text=Part';
      };

      $scope.checkout = function() { $state.go('checkout'); };
    }
  ])

  .controller('CheckoutController', ['$scope', '$state', 'ApiService', 'CartService',
    function($scope, $state, ApiService, CartService) {
      $scope.cart = CartService.cart;
      $scope.addresses = [];
      $scope.order = { address_id: null, shipping_address: '', notes: '' };
      $scope.loading = false;
      $scope.error = null;

      ApiService.get('/users/me/addresses').then(function(r) {
        $scope.addresses = r.data;
        if (r.data.length > 0) {
          var def = r.data.find(function(a){ return a.is_default; });
          $scope.order.address_id = def ? def.id : r.data[0].id;
        }
      });

      if (!$scope.cart) {
        CartService.loadCart().then(function(c) { $scope.cart = c; });
      }

      $scope.placeOrder = function() {
        $scope.loading = true;
        $scope.error = null;
        ApiService.post('/orders', $scope.order).then(function(resp) {
          CartService.loadCart();
          $state.go('order-detail', { id: resp.data.id });
        }).catch(function(err) {
          $scope.error = (err.data && err.data.detail) || 'Не удалось оформить заказ.';
          $scope.loading = false;
        });
      };
    }
  ]);
