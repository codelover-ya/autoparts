angular.module('autoparts')
  .controller('NavController', ['$scope', '$state', '$document', 'AuthService', 'CartService',
    function($scope, $state, $document, AuthService, CartService) {
      $scope.searchQuery = '';
      $scope.authService = AuthService;
      $scope.cartService = CartService;
      $scope.showUserMenu = false;

      var justOpened = false;

      $scope.search = function() {
        if ($scope.searchQuery.trim()) {
          $state.go('catalog', { search: $scope.searchQuery, page: 1 });
          $scope.searchQuery = '';
        }
      };

      $scope.toggleUserMenu = function() {
        $scope.showUserMenu = !$scope.showUserMenu;
        if ($scope.showUserMenu) {
          justOpened = true; // помечаем что только что открыли
        }
      };

      var closeMenu = function() {
        if (justOpened) {
          justOpened = false; // пропускаем первый клик (тот самый что открыл)
          return;
        }
        if ($scope.showUserMenu) {
          $scope.$apply(function() { $scope.showUserMenu = false; });
        }
      };

      document.addEventListener('click', closeMenu, false);

      $scope.$on('$destroy', function() {
        document.removeEventListener('click', closeMenu, false);
      });
    }
  ]);
