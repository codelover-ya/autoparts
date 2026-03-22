angular.module('autoparts')
  .controller('ProfileController', ['$scope', 'ApiService', 'AuthService',
    function($scope, ApiService, AuthService) {
      $scope.user = angular.copy(AuthService.currentUser);
      $scope.addresses = [];
      $scope.saving = false;
      $scope.saved = false;
      $scope.error = null;
      $scope.newAddress = {};
      $scope.showAddForm = false;

      ApiService.get('/users/me/addresses').then(function(r) {
        $scope.addresses = r.data;
      });

      $scope.saveProfile = function() {
        $scope.saving = true;
        $scope.saved = false;
        ApiService.put('/users/me', {
          first_name: $scope.user.first_name,
          last_name: $scope.user.last_name,
          phone: $scope.user.phone,
        }).then(function(r) {
          AuthService.currentUser = r.data;
          $scope.saved = true;
          $scope.saving = false;
        }).catch(function(err) {
          $scope.error = (err.data && err.data.detail) || 'Не удалось сохранить профиль.';
          $scope.saving = false;
        });
      };

      $scope.addAddress = function() {
        ApiService.post('/users/me/addresses', $scope.newAddress).then(function(r) {
          $scope.addresses.push(r.data);
          $scope.newAddress = {};
          $scope.showAddForm = false;
        });
      };

      $scope.deleteAddress = function(addr) {
        ApiService.delete('/users/me/addresses/' + addr.id).then(function() {
          $scope.addresses = $scope.addresses.filter(function(a){ return a.id !== addr.id; });
        });
      };
    }
  ]);
