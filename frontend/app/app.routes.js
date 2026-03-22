angular.module('autoparts')
  .config(['$stateProvider', '$urlRouterProvider', '$locationProvider',
    function($stateProvider, $urlRouterProvider, $locationProvider) {
      // Use hash-based routing - no base href or server config needed
      $locationProvider.html5Mode(false);
      $urlRouterProvider.otherwise('/');

      $stateProvider
        // ── Public ────────────────────────────────────────────────────────────
        .state('home', {
          url: '/',
          templateUrl: '/app/modules/home/home.html',
          controller: 'HomeController',
        })
        .state('car-selector', {
          url: '/cars',
          templateUrl: '/app/modules/cars/car-selector.html',
          controller: 'CarSelectorController',
        })
        .state('catalog', {
          url: '/catalog?search&category&brand&car_brand&car_model&year&min_price&max_price&in_stock&sort&page',
          templateUrl: '/app/modules/catalog/catalog.html',
          controller: 'CatalogController',
        })
        .state('car-brand', {
          url: '/cars/:brandId',
          templateUrl: '/app/modules/cars/cars.html',
          controller: 'CarBrandController',
        })
        .state('car-model', {
          url: '/cars/:brandId/model/:modelId',
          templateUrl: '/app/modules/cars/car-model.html',
          controller: 'CarModelController',
        })
        .state('car-modification', {
          url: '/cars/:brandId/model/:modelId/mod/:modId',
          templateUrl: '/app/modules/cars/car-modification.html',
          controller: 'CarModificationController',
        })
        .state('product', {
          url: '/product/:slug',
          templateUrl: '/app/modules/product/product.html',
          controller: 'ProductController',
        })

        // ── Auth ──────────────────────────────────────────────────────────────
        .state('login', {
          url: '/login',
          templateUrl: '/app/modules/auth/login.html',
          controller: 'LoginController',
        })
                .state('forgot-password', {
          url: '/forgot-password',
          templateUrl: '/app/modules/auth/forgot-password.html',
          controller: 'ForgotPasswordController',
        })
        .state('register', {
          url: '/register',
          templateUrl: '/app/modules/auth/register.html',
          controller: 'RegisterController',
        })

        // ── Customer ──────────────────────────────────────────────────────────
        .state('cart', {
          url: '/cart',
          templateUrl: '/app/modules/cart/cart.html',
          controller: 'CartController',
          data: { requiresAuth: true },
        })
        .state('checkout', {
          url: '/checkout',
          templateUrl: '/app/modules/cart/checkout.html',
          controller: 'CheckoutController',
          data: { requiresAuth: true },
        })
        .state('orders', {
          url: '/orders',
          templateUrl: '/app/modules/orders/orders.html',
          controller: 'OrdersController',
          data: { requiresAuth: true },
        })
        .state('order-detail', {
          url: '/orders/:id',
          templateUrl: '/app/modules/orders/order-detail.html',
          controller: 'OrderDetailController',
          data: { requiresAuth: true },
        })
        .state('profile', {
          url: '/profile',
          templateUrl: '/app/modules/profile/profile.html',
          controller: 'ProfileController',
          data: { requiresAuth: true },
        })

        // ── Admin ─────────────────────────────────────────────────────────────
        .state('admin', {
          url: '/admin',
          templateUrl: '/app/modules/admin/admin.html',
          controller: 'AdminController',
          abstract: true,
          data: { requiresAuth: true, requiresAdmin: true },
        })
        .state('admin.dashboard', {
          url: '/dashboard',
          templateUrl: '/app/modules/admin/dashboard/dashboard.html',
          controller: 'AdminDashboardController',
        })
        .state('admin.products', {
          url: '/products?page&search',
          templateUrl: '/app/modules/admin/products/products.html',
          controller: 'AdminProductsController',
        })
        .state('admin.product-edit', {
          url: '/products/:id/edit',
          templateUrl: '/app/modules/admin/products/product-form.html',
          controller: 'AdminProductFormController',
        })
        .state('admin.product-create', {
          url: '/products/create',
          templateUrl: '/app/modules/admin/products/product-form.html',
          controller: 'AdminProductFormController',
        })
        .state('admin.categories', {
          url: '/categories',
          templateUrl: '/app/modules/admin/categories/categories.html',
          controller: 'AdminCategoriesController',
        })
        .state('admin.brands', {
          url: '/brands',
          templateUrl: '/app/modules/admin/brands/brands.html',
          controller: 'AdminBrandsController',
        })
        .state('admin.cars', {
          url: '/cars',
          templateUrl: '/app/modules/admin/cars/cars.html',
          controller: 'AdminCarsController',
        })
        .state('admin.orders', {
          url: '/orders?page&status',
          templateUrl: '/app/modules/admin/orders/orders.html',
          controller: 'AdminOrdersController',
        })
        .state('admin.order-detail', {
          url: '/orders/:id',
          templateUrl: '/app/modules/admin/orders/order-detail.html',
          controller: 'AdminOrderDetailController',
        })
        .state('admin.users', {
          url: '/users?page&search',
          templateUrl: '/app/modules/admin/users/users.html',
          controller: 'AdminUsersController',
        })
        .state('admin.inventory', {
          url: '/inventory?low_stock',
          templateUrl: '/app/modules/admin/inventory/inventory.html',
          controller: 'AdminInventoryController',
        });
    }
  ]);
