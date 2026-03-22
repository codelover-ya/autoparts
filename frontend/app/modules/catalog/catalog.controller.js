angular.module('autoparts')
  .controller('CatalogController', ['$scope', '$state', '$stateParams', '$http',
    function($scope, $state, $stateParams, $http) {

      // ── State ─────────────────────────────────────────────────────────────
      $scope.products    = [];
      $scope.total       = 0;
      $scope.totalPages  = 0;
      $scope.currentPage = 1;
      $scope.loading     = true;
      $scope.viewMode    = 'grid';

      $scope.categories  = [];
      $scope.brands      = [];
      $scope.carBrands   = [];
      $scope.carModels   = [];
      $scope.carMods     = [];
      $scope.openDropdown = null;

      // Car selector state
      $scope.carSel = {
        brand: null,
        model: null,
        mod:   null,
        year:  null,
        open:  true,
      };
      $scope.carYears = [];

      $scope.filters = {
        search:     $stateParams.search    || '',
        categories: [],
        brands:     $stateParams.brand ? [parseInt($stateParams.brand, 10)] : [],
        car_brand_id: null,
        car_model_id: null,
        year_from:  '',
        year_to:    '',
        min_price:  '',
        max_price:  '',
        in_stock:   false,
        sort:       '',
        page:       1,
      };

      $scope.sortOptions = [
        { value: '',           label: 'По умолчанию'          },
        { value: 'price_asc',  label: 'Цена: по возрастанию'  },
        { value: 'price_desc', label: 'Цена: по убыванию'     },
        { value: 'newest',     label: 'Сначала новые'         },
      ];

      // ── Load reference data ───────────────────────────────────────────────
      $http.get('/api/v1/categories').then(function(r) { $scope.categories = r.data || []; });
      $http.get('/api/v1/brands').then(function(r)     { $scope.brands     = r.data || []; });
      $http.get('/api/v1/car-brands').then(function(r) { $scope.carBrands  = r.data || []; });

      // ── Car selector ──────────────────────────────────────────────────────
      $scope.selectCarBrand = function(cb) {
        $scope.carSel.brand = cb;
        $scope.carSel.model = null;
        $scope.carSel.mod   = null;
        $scope.carSel.year  = null;
        $scope.carModels    = [];
        $scope.carMods      = [];
        $scope.carYears     = [];
        $scope.filters.car_brand_id = cb ? cb.id : null;
        $scope.filters.car_model_id = null;

        if (cb) {
          $http.get('/api/v1/car-models', { params: { car_brand_id: cb.id } })
            .then(function(r) { $scope.carModels = r.data || []; });
        }
        $scope.applyFilters();
      };

      $scope.selectCarModel = function(m) {
        $scope.carSel.model = m;
        $scope.carSel.mod   = null;
        $scope.carSel.year  = null;
        $scope.carMods      = [];
        $scope.carYears     = [];
        $scope.filters.car_model_id = m ? m.id : null;

        if (m) {
          // Build year list from model year range
          var yf = m.year_from || 1990;
          var yt = m.year_to   || new Date().getFullYear();
          $scope.carYears = [];
          for (var y = yt; y >= yf; y--) $scope.carYears.push(y);

          // Load modifications
          $http.get('/api/v1/car-models/' + m.id + '/modifications')
            .then(function(r) { $scope.carMods = r.data || []; });
        }
        $scope.applyFilters();
      };

      $scope.selectCarMod = function(mod) {
        $scope.carSel.mod = mod;
        $scope.applyFilters();
      };

      $scope.selectCarYear = function(y) {
        $scope.carSel.year     = y;
        $scope.filters.year_from = y;
        $scope.filters.year_to   = y;
        $scope.applyFilters();
      };

      $scope.resetCarFilter = function() {
        $scope.carSel = { brand: null, model: null, mod: null, year: null, open: true };
        $scope.carModels = [];
        $scope.carMods   = [];
        $scope.carYears  = [];
        $scope.filters.car_brand_id = null;
        $scope.filters.car_model_id = null;
        $scope.filters.year_from    = '';
        $scope.filters.year_to      = '';
        $scope.applyFilters();
      };

      // ── Year picker ───────────────────────────────────────────────────────
      var NOW = new Date().getFullYear();
      $scope.allYears = [];
      for (var yy = NOW; yy >= 1990; yy--) $scope.allYears.push(yy);

      $scope.showYearPicker = false;
      $scope.yearPickerStep = 'from';

      $scope.openYearPicker = function($event) {
        if ($event) $event.stopPropagation();
        $scope.yearPickerStep = 'from';
        $scope.showYearPicker = !$scope.showYearPicker;
        $scope.openDropdown   = null;
      };
      $scope.selectYear = function(y) {
        if ($scope.yearPickerStep === 'from') {
          $scope.filters.year_from = y;
          $scope.filters.year_to   = '';
          $scope.yearPickerStep    = 'to';
        } else {
          if (y < parseInt($scope.filters.year_from)) {
            $scope.filters.year_to   = $scope.filters.year_from;
            $scope.filters.year_from = y;
          } else {
            $scope.filters.year_to = y;
          }
          $scope.showYearPicker = false;
          $scope.yearPickerStep = 'from';
          $scope.applyFilters();
        }
      };
      $scope.yearClass = function(y) {
        var f = parseInt($scope.filters.year_from);
        var t = parseInt($scope.filters.year_to);
        if (y === f || y === t) return 'selected';
        if (f && t && y > f && y < t) return 'in-range';
        return '';
      };
      $scope.clearYears = function($event) {
        if ($event) $event.stopPropagation();
        $scope.filters.year_from = '';
        $scope.filters.year_to   = '';
        $scope.showYearPicker    = false;
        $scope.yearPickerStep    = 'from';
        $scope.applyFilters();
      };

      document.addEventListener('click', function() {
        $scope.$apply(function() {
          $scope.showYearPicker = false;
          $scope.openDropdown   = null;
        });
      });

      // ── Multi-select helpers ──────────────────────────────────────────────
      $scope.toggleDropdown = function(name, $event) {
        if ($event) $event.stopPropagation();
        $scope.openDropdown   = ($scope.openDropdown === name) ? null : name;
        $scope.showYearPicker = false;
      };

      // Закрывать все дропдауны при клике в любом месте страницы
      document.addEventListener('click', function() {
        if ($scope.openDropdown || $scope.showYearPicker) {
          $scope.$apply(function() {
            $scope.openDropdown   = null;
            $scope.showYearPicker = false;
          });
        }
      });

      $scope.isSelected = function(arr, id) { return arr.indexOf(id) !== -1; };
      $scope.toggleItem  = function(arr, id) {
        var idx = arr.indexOf(id);
        if (idx === -1) arr.push(id); else arr.splice(idx, 1);
        $scope.applyFilters();
      };
      $scope.removeItem = function(arr, id, $event) {
        if ($event) $event.stopPropagation();
        var idx = arr.indexOf(id);
        if (idx !== -1) { arr.splice(idx, 1); $scope.applyFilters(); }
      };
      $scope.getLabel = function(arr, id, field) {
        var f = arr.find(function(x) { return x.id === id; });
        return f ? f[field] : id;
      };

      $scope.hasActiveFilters = function() {
        return $scope.filters.search ||
               $scope.filters.categories.length ||
               $scope.filters.brands.length ||
               $scope.filters.car_brand_id ||
               $scope.filters.car_model_id ||
               $scope.filters.year_from ||
               $scope.filters.year_to ||
               $scope.filters.min_price ||
               $scope.filters.max_price ||
               $scope.filters.in_stock;
      };

      $scope.getWord = function(n, one, two, five) {
        n = Math.abs(n) % 100;
        var n1 = n % 10;
        if (n > 10 && n < 20) return five;
        if (n1 > 1 && n1 < 5) return two;
        if (n1 === 1)          return one;
        return five;
      };

      $scope.quantities = {};
      $scope.cartToast  = { show: false, message: '' };

      $scope._getQty = function(product) {
        var q = parseInt($scope.quantities[product.id], 10);
        return (isNaN(q) || q < 1) ? 1 : Math.min(q, 1000);
      };

      $scope.changeQty = function(product, delta) {
        var q = $scope._getQty(product) + delta;
        $scope.quantities[product.id] = Math.max(1, Math.min(q, 1000));
      };

      $scope.validateQty = function(product) {
        $scope.quantities[product.id] = $scope._getQty(product);
      };

      $scope._showToast = function(productName, qty) {
        $scope.cartToast.message = 'Добавлено ' + qty + ' шт.: ' + productName.substring(0, 40) + (productName.length > 40 ? '…' : '');
        $scope.cartToast.show = true;
        if ($scope._toastTimer) clearTimeout($scope._toastTimer);
        $scope._toastTimer = setTimeout(function() {
          $scope.$apply(function() { $scope.cartToast.show = false; });
        }, 3500);
      };

      $scope.addToCart = function($event, product) {
        $event.preventDefault();
        $event.stopPropagation();
        if (!product || product.stock_quantity === 0) return;
        var qty = $scope._getQty(product);
        try {
          var injector = angular.element(document.body).injector();
          var CartService = injector.get('CartService');
          var AuthService = injector.get('AuthService');
          if (!AuthService.isLoggedIn()) {
            var $state = injector.get('$state');
            $state.go('login');
            return;
          }
          var btn = $event.currentTarget;
          CartService.addItem(product.id, qty).then(function() {
            if (btn) { btn.classList.add('added'); setTimeout(function() { btn.classList.remove('added'); }, 1200); }
            $scope._showToast(product.name, qty);
          }).catch(function(){});
        } catch(e) {}
      };

      // ── Load products ─────────────────────────────────────────────────────
      $scope.loadProducts = function() {
        $scope.loading = true;
        var params = { page: $scope.filters.page, page_size: 16 };
        if ($scope.filters.search)           params.search       = $scope.filters.search;
        if ($scope.filters.categories.length) params.category_id = $scope.filters.categories[0];
        if ($scope.filters.brands.length)    params.brand_id     = $scope.filters.brands[0];
        if ($scope.filters.car_brand_id)     params.car_brand_id = $scope.filters.car_brand_id;
        if ($scope.filters.car_model_id)     params.car_model_id = $scope.filters.car_model_id;
        if ($scope.filters.year_from)        params.year         = $scope.filters.year_from;
        if ($scope.filters.min_price)        params.min_price    = $scope.filters.min_price;
        if ($scope.filters.max_price)        params.max_price    = $scope.filters.max_price;
        if ($scope.filters.in_stock)         params.in_stock     = true;
        if ($scope.filters.sort)             params.sort         = $scope.filters.sort;

        $http.get('/api/v1/products', { params: params })
          .then(function(resp) {
            $scope.products    = resp.data.items || [];
            $scope.total       = resp.data.total      || 0;
            $scope.totalPages  = resp.data.total_pages || 0;
            $scope.currentPage = resp.data.page       || 1;
            $scope.loading     = false;
            // init qty = 1 for each product
            $scope.products.forEach(function(p) {
              if (!$scope.quantities[p.id]) $scope.quantities[p.id] = 1;
            });
          })
          .catch(function() { $scope.loading = false; });
      };

      $scope.applyFilters = function() { $scope.filters.page = 1; $scope.loadProducts(); };

      $scope.clearFilters = function() {
        $scope.filters = {
          search: '', categories: [], brands: [],
          car_brand_id: null, car_model_id: null,
          year_from: '', year_to: '',
          min_price: '', max_price: '',
          in_stock: false, sort: '', page: 1,
        };
        $scope.resetCarFilter();
      };

      $scope.goPage = function(p) {
        if (p < 1 || p > $scope.totalPages) return;
        $scope.filters.page = p;
        $scope.loadProducts();
        window.scrollTo(0, 0);
      };
      $scope.getPages = function() {
        var pages = [], s = Math.max(1, $scope.currentPage - 2), e = Math.min($scope.totalPages, $scope.currentPage + 2);
        for (var i = s; i <= e; i++) pages.push(i);
        return pages;
      };
      $scope.getProductImage = function(product) {
        if (product.images && product.images.length > 0) {
          var pr = product.images.find(function(i) { return i.is_primary; });
          return (pr || product.images[0]).url;
        }
        return 'https://placehold.co/400x300/f4f5f7/999?text=Нет+фото';
      };

      $scope.loadProducts();
    }
  ]);
