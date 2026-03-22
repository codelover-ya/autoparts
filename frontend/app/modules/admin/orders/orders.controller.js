angular.module('autoparts')
  .controller('AdminOrdersController', ['$scope', '$stateParams', 'ApiService',
    function($scope, $stateParams, ApiService) {
      $scope.orders = [];
      $scope.total = 0;
      $scope.loading = true;
      $scope.page = parseInt($stateParams.page) || 1;
      $scope.statusFilter = $stateParams.status || '';
      $scope.statuses = ['', 'new', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];

      var statusLabels = {
        new: 'Новый', confirmed: 'Подтверждён', processing: 'В обработке',
        shipped: 'Отправлен', delivered: 'Доставлен', cancelled: 'Отменён'
      };
      $scope.statusLabel = function(s) { return statusLabels[s] || s; };

      $scope.statusClass = function(s) {
        var m = { new:'primary', confirmed:'info', processing:'warning',
                  shipped:'secondary', delivered:'success', cancelled:'danger' };
        return 'bg-' + (m[s] || 'secondary');
      };

      $scope.load = function() {
        $scope.loading = true;
        var params = { page: $scope.page, page_size: 15 };
        if ($scope.statusFilter) params.status = $scope.statusFilter;
        ApiService.get('/admin/orders', params).then(function(r) {
          $scope.orders = r.data.items;
          $scope.total = r.data.total;
          $scope.totalPages = r.data.total_pages;
          $scope.loading = false;
        }).catch(function() { $scope.loading = false; });
      };

      $scope.goPage = function(p) {
        if (p < 1 || p > $scope.totalPages) return;
        $scope.page = p;
        $scope.load();
      };

      $scope.load();
    }
  ])

  .controller('AdminOrderDetailController', ['$scope', '$stateParams', 'ApiService',
    function($scope, $stateParams, ApiService) {
      $scope.order = null;
      $scope.loading = true;
      $scope.updating = false;
      $scope.statusUpdate = { status: '', comment: '' };
      $scope.error = null;
      $scope.success = null;

      var statusLabels = {
        new: 'Новый', confirmed: 'Подтверждён', processing: 'В обработке',
        shipped: 'Отправлен', delivered: 'Доставлен', cancelled: 'Отменён'
      };
      $scope.statusLabel = function(s) { return statusLabels[s] || s; };

      var transitions = {
        new: ['confirmed', 'cancelled'],
        confirmed: ['processing', 'cancelled'],
        processing: ['shipped', 'cancelled'],
        shipped: ['delivered'],
        delivered: [], cancelled: [],
      };

      $scope.statusClass = function(s) {
        var m = { new:'primary', confirmed:'info', processing:'warning',
                  shipped:'secondary', delivered:'success', cancelled:'danger' };
        return 'badge bg-' + (m[s] || 'secondary');
      };

      $scope.load = function() {
        $scope.loading = true;
        ApiService.get('/admin/orders/' + $stateParams.id).then(function(r) {
          $scope.order = r.data;
          $scope.nextStatuses = transitions[r.data.status] || [];
          $scope.loading = false;
        }).catch(function() { $scope.loading = false; });
      };

      $scope.updateStatus = function() {
        if (!$scope.statusUpdate.status) return;
        $scope.updating = true;
        $scope.error = null;
        ApiService.patch('/admin/orders/' + $stateParams.id + '/status', $scope.statusUpdate)
          .then(function(r) {
            $scope.order = r.data;
            $scope.nextStatuses = transitions[r.data.status] || [];
            $scope.statusUpdate = { status: '', comment: '' };
            $scope.success = 'Статус изменён на: ' + statusLabels[r.data.status];
            $scope.updating = false;
          }).catch(function(e) {
            $scope.error = (e.data && e.data.detail) || 'Не удалось изменить статус.';
            $scope.updating = false;
          });
      };

      $scope.load();
    }
  ]);
