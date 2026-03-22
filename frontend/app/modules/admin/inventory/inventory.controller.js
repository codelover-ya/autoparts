angular.module('autoparts')
  .controller('AdminInventoryController', ['$scope', '$stateParams', 'ApiService',
    function($scope, $stateParams, ApiService) {
      $scope.items = [];
      $scope.total = 0;
      $scope.loading = true;
      $scope.lowStockOnly = $stateParams.low_stock === 'true' || false;
      $scope.page = 1;
      $scope.editing = {};

      $scope.load = function() {
        $scope.loading = true;
        var params = { page: $scope.page, page_size: 50 };
        if ($scope.lowStockOnly) params.low_stock = true;
        ApiService.get('/admin/inventory', params).then(function(r) {
          $scope.items = r.data.items;
          $scope.total = r.data.total;
          $scope.totalPages = r.data.total_pages;
          $scope.loading = false;
        }).catch(function() { $scope.loading = false; });
      };

      $scope.startEdit = function(item) {
        $scope.editing[item.id] = item.stock_quantity;
      };

      $scope.saveStock = function(item) {
        var qty = parseInt($scope.editing[item.id]);
        if (isNaN(qty) || qty < 0) return;
        ApiService.patch('/admin/inventory/' + item.id + '?stock_quantity=' + qty)
          .then(function() {
            item.stock_quantity = qty;
            delete $scope.editing[item.id];
          });
      };

      $scope.cancelEdit = function(item) {
        delete $scope.editing[item.id];
      };

      $scope.stockClass = function(qty) {
        if (qty <= 0) return 'text-danger fw-bold';
        if (qty <= 5) return 'text-warning fw-bold';
        return 'text-success';
      };

      $scope.load();
    }
  ]);
