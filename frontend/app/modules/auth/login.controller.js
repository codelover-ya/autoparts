angular.module('autoparts')
  .controller('LoginController', ['$scope', '$state', 'AuthService', 'CartService',
    function($scope, $state, AuthService, CartService) {
      if (AuthService.isLoggedIn()) { $state.go('home'); return; }

      $scope.credentials = { email: '', password: '' };
      $scope.loading = false;
      $scope.error = null;

      $scope.login = function() {
        $scope.loading = true;
        $scope.error = null;
        AuthService.login($scope.credentials.email, $scope.credentials.password)
          .then(function() {
            CartService.loadCart();
            $state.go('home');
          })
          .catch(function(err) {
            $scope.error = (err.data && err.data.detail) || 'Неверный email или пароль.';
            $scope.loading = false;
          });
      };
    }
  ]);
