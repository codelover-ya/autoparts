angular.module('autoparts')
  .controller('OrdersController', ['$scope', 'ApiService',
    function($scope, ApiService) {
      $scope.orders = [];
      $scope.total = 0;
      $scope.loading = true;
      $scope.page = 1;

      var statusLabels = {
        new: 'Новый', confirmed: 'Подтверждён', processing: 'В обработке',
        shipped: 'Отправлен', delivered: 'Доставлен', cancelled: 'Отменён'
      };

      $scope.statusLabel = function(s) { return statusLabels[s] || s; };

      $scope.load = function() {
        ApiService.get('/orders', { page: $scope.page, page_size: 10 }).then(function(r) {
          $scope.orders = r.data.items;
          $scope.total = r.data.total;
          $scope.totalPages = r.data.total_pages;
          $scope.loading = false;
        }).catch(function() { $scope.loading = false; });
      };

      $scope.statusClass = function(s) {
        var m = { new:'primary', confirmed:'info', processing:'warning',
                  shipped:'secondary', delivered:'success', cancelled:'danger' };
        return 'bg-' + (m[s] || 'secondary');
      };

      $scope.load();
    }
  ])

  .controller('OrderDetailController', ['$scope', '$stateParams', 'ApiService',
    function($scope, $stateParams, ApiService) {
      $scope.order = null;
      $scope.loading = true;

      var statusLabels = {
        new: 'Новый', confirmed: 'Подтверждён', processing: 'В обработке',
        shipped: 'Отправлен', delivered: 'Доставлен', cancelled: 'Отменён'
      };

      $scope.statusLabel = function(s) { return statusLabels[s] || s; };

      ApiService.get('/orders/' + $stateParams.id).then(function(r) {
        $scope.order = r.data;
        $scope.loading = false;
      }).catch(function() { $scope.loading = false; });

      $scope.statusClass = function(s) {
        var m = { new:'primary', confirmed:'info', processing:'warning',
                  shipped:'secondary', delivered:'success', cancelled:'danger' };
        return 'badge bg-' + (m[s] || 'secondary');
      };
    }
  ]);
