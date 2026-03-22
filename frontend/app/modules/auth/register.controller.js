angular.module('autoparts')
  .controller('RegisterController', ['$scope', '$state', 'AuthService',
    function($scope, $state, AuthService) {
      if (AuthService.isLoggedIn()) { $state.go('home'); return; }

      $scope.user = { email: '', password: '', first_name: '', last_name: '' };
      $scope.loading = false;
      $scope.error = null;
      $scope.success = false;

      $scope.register = function() {
        $scope.loading = true;
        $scope.error = null;
        AuthService.register($scope.user).then(function() {
          $scope.success = true;
          $scope.loading = false;
          setTimeout(function() {
            $scope.$apply(function() { $state.go('login'); });
          }, 1500);
        }).catch(function(err) {
          $scope.error = (err.data && err.data.detail) || 'Ошибка регистрации. Попробуйте ещё раз.';
          $scope.loading = false;
        });
      };
    }
  ]);
