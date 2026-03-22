angular.module('autoparts')
  .controller('AdminController', ['$scope', '$state', 'AuthService',
    function($scope, $state, AuthService) {
      $scope.authService = AuthService;
      $scope.currentState = function() { return $state.current.name; };
      $scope.sidebarItems = [
        { state: 'admin.dashboard',  label: 'Дашборд',       icon: 'fa-tachometer-alt' },
        { state: 'admin.products',   label: 'Товары',         icon: 'fa-box-open' },
        { state: 'admin.categories', label: 'Категории',      icon: 'fa-tags' },
        { state: 'admin.brands',     label: 'Бренды',         icon: 'fa-star' },
        { state: 'admin.cars',       label: 'Автомобили',     icon: 'fa-car' },
        { state: 'admin.orders',     label: 'Заказы',         icon: 'fa-shopping-bag' },
        { state: 'admin.users',      label: 'Пользователи',   icon: 'fa-users' },
        { state: 'admin.inventory',  label: 'Склад',          icon: 'fa-warehouse' },
      ];
    }
  ]);
