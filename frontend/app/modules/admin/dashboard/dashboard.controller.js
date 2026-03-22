angular.module('autoparts')
  .controller('AdminDashboardController', ['$scope', 'ApiService',
    function($scope, ApiService) {
      $scope.stats = null;
      $scope.loading = true;
      $scope.recentOrders = [];

      var statusLabels = {
        new: 'Новый', confirmed: 'Подтверждён', processing: 'В обработке',
        shipped: 'Отправлен', delivered: 'Доставлен', cancelled: 'Отменён'
      };
      $scope.statusLabel = function(s) { return statusLabels[s] || s; };

      ApiService.get('/admin/dashboard').then(function(r) {
        $scope.stats = r.data;
        $scope.loading = false;
      }).catch(function() { $scope.loading = false; });

      ApiService.get('/admin/orders', { page: 1, page_size: 5 }).then(function(r) {
        $scope.recentOrders = r.data.items || [];
      });

      $scope.statusClass = function(s) {
        var m = { new:'primary', confirmed:'info', processing:'warning',
                  shipped:'secondary', delivered:'success', cancelled:'danger' };
        return 'bg-' + (m[s] || 'secondary');
      };
    }
  ]);
