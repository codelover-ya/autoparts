angular.module('autoparts')
  .controller('ProductController', ['$scope', '$stateParams', '$state', 'ApiService', 'CartService', 'AuthService',
    function($scope, $stateParams, $state, ApiService, CartService, AuthService) {
      $scope.product = null;
      $scope.loading = true;
      $scope.quantity = 1;
      $scope.adding = false;
      $scope.addedMsg = null;
      $scope.error = null;
      $scope.selectedImage = null;

      ApiService.get('/products/slug/' + $stateParams.slug).then(function(resp) {
        $scope.product = resp.data;
        $scope.loading = false;
        var primary = resp.data.images && resp.data.images.find(function(i) { return i.is_primary; });
        $scope.selectedImage = primary ? primary.url : (resp.data.images && resp.data.images[0] ? resp.data.images[0].url : null);
      }).catch(function() {
        $scope.loading = false;
        $scope.error = 'Товар не найден.';
      });

      $scope.selectImage = function(img) {
        $scope.selectedImage = img.url;
      };

      // Всегда держим quantity как целое число в допустимом диапазоне
      $scope.setQty = function(val) {
        var n = parseInt(val, 10);
        if (isNaN(n) || n < 1) n = 1;
        var max = Math.min($scope.product ? $scope.product.stock_quantity : 1000, 1000);
        if (n > max) n = max;
        $scope.quantity = n;
      };

      $scope.addToCart = function() {
        if (!AuthService.isLoggedIn()) {
          $state.go('login');
          return;
        }
        // Гарантируем integer перед отправкой
        var qty = parseInt($scope.quantity, 10);
        if (isNaN(qty) || qty < 1) qty = 1;

        $scope.adding = true;
        $scope.addedMsg = null;
        $scope.error = null;

        CartService.addItem($scope.product.id, qty).then(function() {
          $scope.addedMsg = 'Добавлено ' + qty + ' шт. в корзину!';
          $scope.adding = false;
          setTimeout(function() { $scope.$apply(function() { $scope.addedMsg = null; }); }, 2500);
        }).catch(function(err) {
          $scope.adding = false;
          $scope.error = (err.data && err.data.detail) || 'Не удалось добавить в корзину.';
        });
      };
    }
  ]);
