angular.module('autoparts')
  .controller('AdminUsersController', ['$scope', '$stateParams', 'ApiService',
    function($scope, $stateParams, ApiService) {
      $scope.users = [];
      $scope.total = 0;
      $scope.loading = true;
      $scope.search = $stateParams.search || '';
      $scope.page = parseInt($stateParams.page) || 1;

      var roleLabels = { admin: 'Администратор', customer: 'Покупатель', guest: 'Гость' };
      $scope.roleLabel = function(r) { return roleLabels[r] || r; };

      $scope.load = function() {
        $scope.loading = true;
        var params = { page: $scope.page, page_size: 20 };
        if ($scope.search) params.search = $scope.search;
        ApiService.get('/admin/users', params).then(function(r) {
          $scope.users = r.data.items;
          $scope.total = r.data.total;
          $scope.totalPages = r.data.total_pages;
          $scope.loading = false;
        }).catch(function() { $scope.loading = false; });
      };

      $scope.toggleStatus = function(user) {
        ApiService.patch('/admin/users/' + user.id + '/status?is_active=' + !user.is_active)
          .then(function() { user.is_active = !user.is_active; });
      };

      $scope.goPage = function(p) {
        if (p < 1 || p > $scope.totalPages) return;
        $scope.page = p;
        $scope.load();
      };

      $scope.load();
    }
  ]);
