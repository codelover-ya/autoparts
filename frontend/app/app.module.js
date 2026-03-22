angular.module('autoparts', ['ui.router'])

  .run(['$rootScope', '$state', '$window', 'AuthService', 'CartService',
    function($rootScope, $state, $window, AuthService, CartService) {
      $rootScope.authService = AuthService;
      $rootScope.cartService = CartService;
      $rootScope.showScrollTop = false;

      $rootScope.isAdminState = function() {
        return $state.includes('admin');
      };

      $rootScope.scrollToTop = function() {
        $window.scrollTo({ top: 0, behavior: 'smooth' });
      };

      // Track scroll position for scroll-to-top button
      angular.element($window).on('scroll', function() {
        $rootScope.$apply(function() {
          $rootScope.showScrollTop = $window.pageYOffset > 300;
        });
      });

      $rootScope.$on('$stateChangeStart', function(event, toState) {
        if (toState.data && toState.data.requiresAuth && !AuthService.isLoggedIn()) {
          event.preventDefault();
          $state.go('login');
        }
        if (toState.data && toState.data.requiresAdmin && !AuthService.isAdmin()) {
          event.preventDefault();
          $state.go('home');
        }
      });

      if (AuthService.isLoggedIn()) {
        CartService.loadCart();
      }
    }
  ]);
